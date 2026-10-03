import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';

const TYPE_LABELS = {
  intervention: 'Intervention',
  controle: 'Contrôle',
  anomalie: 'Anomalie',
};

const TYPE_FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'intervention', label: 'Interventions' },
  { value: 'controle', label: 'Contrôle' },
  { value: 'anomalie', label: 'Anomalies' },
];

function Archives() {
  const navigate = useNavigate();
  const { siteId, '*': splat } = useParams();
  const location = useLocation();

  const pathSegments = splat ? splat.split('/').filter(Boolean) : [];
  const branchId =
    pathSegments.length > 0
      ? pathSegments[pathSegments.length - 1]
      : null;

  const [siteName, setSiteName] = useState(
    location.state?.siteName || ''
  );
  const [nodeName, setNodeName] = useState(
    location.state?.nodeName || ''
  );

  const [rapports, setRapports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // ======================================================
  // FILTRE PAR MOIS
  // ======================================================
  const [monthFilter, setMonthFilter] = useState('');

  const [selectedRapport, setSelectedRapport] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'admin';

  // ======================================================
  // CHARGER LE NOM DU NODE
  // ======================================================
  const fetchNodeInfo = async () => {
    try {
      let currentSiteName = siteName;

      if (!currentSiteName) {
        const res = await api.get('/societes');
        const sites = Array.isArray(res.data) ? res.data : [];
        const site = sites.find(
          (s) => String(s.id) === String(siteId)
        );

        if (site) {
          currentSiteName = site.nom;
          setSiteName(site.nom);
        }
      }

      if (branchId) {
        const res = await api.get(`/branches/${branchId}`);

        if (res.data?.nom) {
          setNodeName(res.data.nom);
        }
      } else if (!nodeName) {
        setNodeName(currentSiteName || '');
      }
    } catch (err) {
      console.error('Erreur chargement contexte :', err);
    }
  };

  // ======================================================
  // CHARGER LES RAPPORTS
  // ======================================================
  const fetchRapports = async () => {
    try {
      setLoading(true);
      setError('');

      let url = `/rapports?societe_id=${siteId}`;
      url += `&branch_id=${branchId ? branchId : 'null'}`;

      const res = await api.get(url);

      setRapports(
        Array.isArray(res.data) ? res.data : []
      );
    } catch (err) {
      console.error('Erreur chargement rapports :', err);

      setError(
        err.response?.data?.message ||
          'Impossible de charger les archives.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNodeInfo();
    fetchRapports();
  }, [siteId, branchId]);

  // ======================================================
  // LISTE DES MOIS DISPONIBLES
  // ======================================================
  const monthOptions = useMemo(() => {
    const months = [
      ...new Set(
        rapports
          .filter((rapport) => rapport.date_rapport)
          .map((rapport) =>
            String(rapport.date_rapport).slice(0, 7)
          )
          .filter((month) =>
            /^\d{4}-\d{2}$/.test(month)
          )
      ),
    ];

    return months.sort().reverse();
  }, [rapports]);

  // ======================================================
  // AFFICHAGE DU MOIS
  // ======================================================
  const formatMonth = (value) => {
    if (!value) return '';

    try {
      const [year, month] = value.split('-');

      const date = new Date(
        Number(year),
        Number(month) - 1,
        1
      );

      return date.toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return value;
    }
  };

  // ======================================================
  // FILTRAGE CLIENT
  // ======================================================
  const filteredRapports = useMemo(() => {
    let list = rapports;

    if (typeFilter) {
      list = list.filter(
        (r) => r.type === typeFilter
      );
    }

    if (monthFilter) {
      list = list.filter((r) => {
        const reportMonth = String(
          r.date_rapport || ''
        ).slice(0, 7);

        return reportMonth === monthFilter;
      });
    }

    const term = search.trim().toLowerCase();

    if (term) {
      list = list.filter((r) =>
        (r.convoyeur_nom || '')
          .toLowerCase()
          .includes(term)
      );
    }

    return list;
  }, [rapports, typeFilter, monthFilter, search]);

  // ======================================================
  // MODIFIER UN RAPPORT
  // ======================================================
  const handleEditRapport = (rapport) => {
    if (!rapport) return;

    navigate(
      `/sites/${siteId}/convoyeur/${rapport.convoyeur_id}/reports`,
      {
        state: {
          siteName,
          nodeName,
          archivePath: splat || '',
          editRapport: rapport,
        },
      }
    );
  };

  // ======================================================
  // SUPPRIMER UN RAPPORT
  // ======================================================
  const handleDelete = async (rapport) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer ce rapport (${
        TYPE_LABELS[rapport.type] || rapport.type
      } — ${rapport.convoyeur_nom || ''}) ?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);

      await api.delete(`/rapports/${rapport.id}`);

      setRapports((prev) =>
        prev.filter(
          (item) => item.id !== rapport.id
        )
      );

      setSelectedRapport(null);
    } catch (err) {
      console.error(
        'Erreur suppression rapport :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors de la suppression du rapport.'
      );
    } finally {
      setDeleting(false);
    }
  };

  // ======================================================
  // RETOUR
  // ======================================================
  const goBack = () => {
    navigate(
      `/sites/${siteId}/convoyeurs${
        splat ? '/' + splat : ''
      }`,
      {
        state: {
          siteName,
          nodeName,
        },
      }
    );
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // ======================================================
  // URL FICHIER
  // ======================================================
  const getFileUrl = (url) => {
    if (!url) return '';

    if (
      url.startsWith('http://') ||
      url.startsWith('https://')
    ) {
      return url;
    }

    const apiBase =
      api.defaults?.baseURL ||
      'https://hosh-backend.bonto.run/api';

    const serverBase = apiBase.replace(
      /\/api\/?$/,
      ''
    );

    return `${serverBase}${url}`;
  };

  // ======================================================
  // PHOTOS D'UN RAPPORT
  // Retourne toutes les photos du rapport.
  // Compatible avec les anciens rapports.
  // ======================================================
  const getReportPhotos = (rapport) => {
    if (!rapport) return [];

    const fromTable = Array.isArray(rapport.photos)
      ? rapport.photos
          .map((photo) =>
            typeof photo === 'string'
              ? photo
              : photo?.photo_url
          )
          .filter(Boolean)
      : [];

    if (fromTable.length > 0) {
      return fromTable;
    }

    // Compatibilité avec les anciens rapports
    // qui possèdent uniquement photo_url.
    return rapport.photo_url
      ? [rapport.photo_url]
      : [];
  };

  // ======================================================
  // FORMAT DATE/HEURE
  // ======================================================
  const formatDate = (value) => {
    if (!value) return '—';

    try {
      return new Date(value).toLocaleDateString(
        'fr-FR'
      );
    } catch {
      return value;
    }
  };

  const formatDateTime = (value) => {
    if (!value) return '—';

    try {
      return new Date(value).toLocaleString(
        'fr-FR'
      );
    } catch {
      return value;
    }
  };

  return (
    <div className="ar-page">
      <div className="background-grid"></div>

      <header className="ar-header">
        <div className="brand-area">
          <img
            src={logo}
            alt="HOSCH Maroc"
            className="hosch-logo"
          />
        </div>

        <div className="header-right">
          <div className="header-title">
            <div className="header-title-line"></div>
            SYSTÈME DE GESTION
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Déconnexion"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </header>

      <div className="ar-content-aligner">
        <main className="ar-main">
          <button
            className="back-link"
            onClick={goBack}
          >
            ← Retour à {nodeName || 'ce niveau'}
          </button>

          <div className="ar-top">
            <div>
              <p className="ar-label">
                {siteName || 'SITE'}
              </p>

              <h1 className="ar-title">
                Archives des rapports —{' '}
                {nodeName || '...'}
              </h1>
            </div>
          </div>

          {/* FILTRES */}
          <div className="ar-filters">
            <div className="search-box">
              <svg
                viewBox="0 0 24 24"
                width="17"
                height="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                />
                <path d="m20 20-4-4" />
              </svg>

              <input
                type="text"
                placeholder="Rechercher par convoyeur..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />

              {search && (
                <button
                  className="clear-search"
                  onClick={() =>
                    setSearch('')
                  }
                >
                  ×
                </button>
              )}
            </div>

            {/* FILTRE PAR MOIS */}
            <div className="month-filter">
              <select
                value={monthFilter}
                onChange={(e) =>
                  setMonthFilter(e.target.value)
                }
              >
                <option value="">
                  Tous les mois
                </option>

                {monthOptions.map((month) => (
                  <option
                    key={month}
                    value={month}
                  >
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            </div>

            <div className="type-tabs">
              {TYPE_FILTERS.map((tf) => (
                <button
                  key={tf.value}
                  className={
                    typeFilter === tf.value
                      ? 'type-tab type-tab-active'
                      : 'type-tab'
                  }
                  onClick={() =>
                    setTypeFilter(tf.value)
                  }
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          <p className="ar-count">
            {filteredRapports.length} rapport
            {filteredRapports.length !== 1
              ? 's'
              : ''}
          </p>

          {error && (
            <div className="error-message">
              <span>!</span>
              {error}
            </div>
          )}

          {loading ? (
            <p className="loading-text">
              Chargement des archives...
            </p>
          ) : (
            <div className="ar-list">
              {filteredRapports.map(
                (rapport) => (
                  <div
                    key={rapport.id}
                    className="ar-row"
                    onClick={() =>
                      setSelectedRapport(
                        rapport
                      )
                    }
                  >
                    <span
                      className={`ar-type-badge ar-type-${rapport.type}`}
                    >
                      {TYPE_LABELS[
                        rapport.type
                      ] || rapport.type}
                    </span>

                    <div className="ar-row-main">
                      <span className="ar-row-convoyeur">
                        {rapport.convoyeur_nom ||
                          'Convoyeur non précisé'}

                        {rapport.convoyeur_prenom
                          ? ` ${rapport.convoyeur_prenom}`
                          : ''}
                      </span>

                      <span className="ar-row-snippet">
                        {rapport.intervention_texte ||
                          'Aucune description.'}
                      </span>
                    </div>

                    <div className="ar-row-dates">
                      <span className="ar-row-date">
                        {formatDate(
                          rapport.date_rapport
                        )}
                      </span>

                      <span className="ar-row-added">
                        Ajouté le{' '}
                        {formatDateTime(
                          rapport.created_at
                        )}
                      </span>
                    </div>

                    <span className="ar-row-arrow">
                      →
                    </span>
                  </div>
                )
              )}

              {filteredRapports.length === 0 &&
                !loading && (
                  <div className="empty-state">
                    <p>
                      Aucun rapport archivé pour ce
                      niveau.
                    </p>
                  </div>
                )}
            </div>
          )}
        </main>
      </div>

      <div className="user-info-block-reference">
        <div className="user-avatar-reference">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle
              cx="12"
              cy="8"
              r="3.5"
            />
            <path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5" />
          </svg>
        </div>

        <div className="user-details-reference">
          <span className="user-name">
            {user.nom}
          </span>

          <span className="user-role">
            {isAdmin
              ? 'Administrateur'
              : 'Technicien'}
          </span>
        </div>
      </div>

      <footer className="ar-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      {/* ==================================================
          MODAL DETAIL RAPPORT
          ================================================== */}
      {selectedRapport && (
        <div
          className="modal-overlay"
          onClick={() =>
            setSelectedRapport(null)
          }
        >
          <div
            className="modal-box"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <div className="modal-header">
              <div>
                <span
                  className={`ar-type-badge ar-type-${selectedRapport.type}`}
                >
                  {TYPE_LABELS[
                    selectedRapport.type
                  ] || selectedRapport.type}
                </span>

                <h2>
                  {selectedRapport.convoyeur_nom ||
                    'Convoyeur non précisé'}
                </h2>

                <p>
                  Rapport du{' '}
                  {formatDate(
                    selectedRapport.date_rapport
                  )}{' '}
                  — ajouté le{' '}
                  {formatDateTime(
                    selectedRapport.created_at
                  )}
                </p>
              </div>

              <button
                className="modal-close"
                onClick={() =>
                  setSelectedRapport(null)
                }
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              {selectedRapport.convoyeur_prenom && (
                <div className="detail-row">
                  <span className="detail-label">
                    PRÉNOM DU CONVOYEUR
                  </span>

                  <span className="detail-value">
                    {
                      selectedRapport.convoyeur_prenom
                    }
                  </span>
                </div>
              )}

              <div className="detail-row">
                <span className="detail-label">
                  L'INTERVENTION
                </span>

                <span className="detail-value">
                  {selectedRapport.intervention_texte ||
                    '—'}
                </span>
              </div>

              <div className="detail-row">
                <span className="detail-label">
                  REMARQUE
                </span>

                <span className="detail-value">
                  {selectedRapport.remarque ||
                    '—'}
                </span>
              </div>

              {/* ==================================================
                  GALERIE PHOTOS
                  ================================================== */}
              {getReportPhotos(
                selectedRapport
              ).length > 0 && (
                <div className="detail-row">
                  <span className="detail-label">
                    PHOTOS (
                    {
                      getReportPhotos(
                        selectedRapport
                      ).length
                    }
                    )
                  </span>

                  <div className="photo-gallery">
                    {getReportPhotos(
                      selectedRapport
                    ).map(
                      (photoUrl, index) => (
                        <a
                          key={`${selectedRapport.id}-${index}`}
                          className="photo-thumb"
                          href={getFileUrl(
                            photoUrl
                          )}
                          target="_blank"
                          rel="noreferrer"
                          title={`Photo ${
                            index + 1
                          }`}
                        >
                          <img
                            src={getFileUrl(
                              photoUrl
                            )}
                            alt={`Photo ${
                              index + 1
                            }`}
                            loading="lazy"
                          />
                        </a>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* ==================================================
                  DOCUMENTS ET MÉDIAS
                  ================================================== */}
              {(
                selectedRapport.autorisation_image_url ||
                selectedRapport.video_url ||
                selectedRapport.pdf_url
              ) && (
                <div className="detail-files">

                  {/* AUTORISATION */}
                  {selectedRapport.autorisation_image_url && (
                    <a
                      className="detail-file"
                      href={getFileUrl(
                        selectedRapport.autorisation_image_url
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Autorisation de travail
                    </a>
                  )}

                  {/* VIDÉO */}
                  {selectedRapport.video_url && (
                    <a
                      className="detail-file"
                      href={getFileUrl(
                        selectedRapport.video_url
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Vidéo
                    </a>
                  )}

                  {/* PDF */}
                  {selectedRapport.pdf_url && (
                    <a
                      className="detail-file"
                      href={getFileUrl(
                        selectedRapport.pdf_url
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      PDF
                    </a>
                  )}

                </div>
              )}
            </div>

            <div className="modal-actions">

              {/* MODIFIER LE RAPPORT */}
              <button
                className="modal-edit"
                onClick={() =>
                  handleEditRapport(
                    selectedRapport
                  )
                }
              >
                Modifier le rapport
              </button>

              <button
                className="modal-cancel"
                onClick={() =>
                  setSelectedRapport(null)
                }
              >
                Fermer
              </button>

              {isAdmin && (
                <button
                  className="modal-delete"
                  onClick={() =>
                    handleDelete(
                      selectedRapport
                    )
                  }
                  disabled={deleting}
                >
                  {deleting
                    ? 'Suppression...'
                    : 'Supprimer'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        * { box-sizing: border-box; }

        .ar-page {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 15%, rgba(242,111,33,0.05), transparent 32%),
            linear-gradient(135deg, #090a0c 0%, #0d0f12 45%, #08090b 100%);
          color: #f1f1f1;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .background-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.4;
          background-image:
            linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: linear-gradient(to bottom, black 0%, black 40%, transparent 100%);
          -webkit-mask-image: linear-gradient(to bottom, black 0%, black 40%, transparent 100%);
        }

        .ar-header {
          position: relative;
          z-index: 2;
          height: 96px;
          padding: 0 58px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255,255,255,0.07);
          background: rgba(7,8,10,0.72);
          backdrop-filter: blur(12px);
        }

        .brand-area { display: flex; align-items: center; }

        .hosch-logo {
          width: 126px;
          height: auto;
          max-height: 60px;
          object-fit: contain;
          display: block;
        }

        .header-right { display: flex; align-items: center; gap: 20px; }

        .header-title {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #73757A;
          font-size: 10px;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .header-title-line {
          width: 30px;
          height: 1px;
          background: #F26F21;
        }

        .logout-button {
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          background: transparent;
          color: #85878b;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .logout-button:hover {
          color: #e88989;
          border-color: rgba(220,70,70,0.3);
          background: rgba(220,70,70,0.06);
        }

        .ar-content-aligner {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
        }

        .ar-main {
          position: relative;
          z-index: 1;
          padding: 40px 24px 100px 24px;
        }

        .back-link {
          background: none;
          border: none;
          color: #85878b;
          font-size: 12px;
          cursor: pointer;
          margin-bottom: 24px;
          padding: 0 0 0 44px;
          transition: color 0.2s ease;
        }

        .back-link:hover { color: #F26F21; }

        .ar-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 24px;
          flex-wrap: wrap;
          gap: 16px;
          padding-left: 44px;
        }

        .ar-label {
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 3px;
          margin: 0 0 8px;
        }

        .ar-title {
          color: #f4f4f4;
          font-size: 24px;
          font-weight: 800;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .ar-filters {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 14px;
          padding-left: 44px;
          margin-bottom: 10px;
        }

        .search-box {
          position: relative;
          width: 100%;
          max-width: 340px;
        }

        .search-box svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #686b70;
          pointer-events: none;
        }

        .search-box input {
          width: 100%;
          height: 40px;
          padding: 0 36px 0 42px;
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 8px;
          background: rgba(16,18,22,0.9);
          color: #ededed;
          outline: none;
          font-size: 12px;
        }

        .search-box input:focus {
          border-color: rgba(242,111,33,0.55);
        }

        .clear-search {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          width: 22px;
          height: 22px;
          border: none;
          border-radius: 5px;
          background: rgba(255,255,255,0.06);
          color: #888b90;
          cursor: pointer;
        }

        .type-tabs {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .type-tab {
          padding: 8px 14px;
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 20px;
          background: rgba(255,255,255,0.025);
          color: #85878b;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .type-tab:hover { color: #f1f1f1; }

        .type-tab-active {
          color: #111;
          background: #F26F21;
          border-color: #F26F21;
        }

        .month-filter {
          position: relative;
          flex-shrink: 0;
        }

        .month-filter select {
          height: 40px;
          min-width: 155px;
          padding: 0 34px 0 13px;
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 8px;
          background: rgba(16,18,22,0.9);
          color: #ededed;
          outline: none;
          font-size: 11px;
          cursor: pointer;
          appearance: none;
          -webkit-appearance: none;
          background-image:
            linear-gradient(45deg, transparent 50%, #85878b 50%),
            linear-gradient(135deg, #85878b 50%, transparent 50%);
          background-position:
            calc(100% - 15px) 17px,
            calc(100% - 10px) 17px;
          background-size:
            5px 5px,
            5px 5px;
          background-repeat: no-repeat;
        }

        .month-filter select:focus {
          border-color: rgba(242,111,33,0.55);
        }

        .month-filter select option {
          background: #101216;
          color: #ededed;
        }

        .ar-count {
          padding-left: 44px;
          margin: 0 0 16px;
          color: #55585d;
          font-size: 11px;
        }

        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 20px;
          margin-left: 44px;
          padding: 10px 12px;
          border: 1px solid rgba(220,70,70,0.25);
          background: rgba(220,70,70,0.06);
          border-radius: 6px;
          color: #e88989;
          font-size: 12px;
        }

        .error-message span {
          width: 18px;
          height: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(220,70,70,0.2);
          font-weight: 700;
        }

        .loading-text {
          color: #5e6166;
          font-size: 13px;
          padding-left: 44px;
        }

        .ar-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding-left: 44px;
        }

        .ar-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px 18px;
          background: linear-gradient(145deg, rgba(23,25,29,0.9), rgba(14,16,19,0.9));
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .ar-row:hover {
          border-color: rgba(242,111,33,0.4);
          transform: translateY(-2px);
        }

        .ar-type-badge {
          flex-shrink: 0;
          padding: 5px 11px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .ar-type-intervention {
          color: #F26F21;
          background: rgba(242,111,33,0.1);
          border: 1px solid rgba(242,111,33,0.3);
        }

        .ar-type-controle {
          color: #6fa8dc;
          background: rgba(111,168,220,0.1);
          border: 1px solid rgba(111,168,220,0.3);
        }

        .ar-type-anomalie {
          color: #e88989;
          background: rgba(220,70,70,0.1);
          border: 1px solid rgba(220,70,70,0.3);
        }

        .ar-row-main {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .ar-row-convoyeur {
          color: #f1f1f1;
          font-size: 13px;
          font-weight: 700;
        }

        .ar-row-snippet {
          color: #6a6d72;
          font-size: 11px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .ar-row-dates {
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
          text-align: right;
        }

        .ar-row-date {
          color: #ededed;
          font-size: 12px;
          font-weight: 700;
        }

        .ar-row-added {
          color: #55585d;
          font-size: 10px;
        }

        .ar-row-arrow {
          flex-shrink: 0;
          color: #45484d;
          font-size: 16px;
        }

        .ar-row:hover .ar-row-arrow {
          color: #F26F21;
        }

        .empty-state {
          padding: 50px 20px;
          text-align: center;
          border: 1px dashed rgba(255,255,255,0.1);
          border-radius: 10px;
          background: rgba(14,16,19,0.6);
          color: #5e6166;
          font-size: 12px;
        }

        .user-info-block-reference {
          position: fixed;
          left: 24px;
          bottom: 24px;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 16px 10px 10px;
          background: rgba(23,25,29,0.9);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          backdrop-filter: blur(10px);
        }

        .user-avatar-reference {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(242,111,33,0.12);
          border: 1px solid rgba(242,111,33,0.3);
          color: #F26F21;
        }

        .user-details-reference {
          display: flex;
          flex-direction: column;
        }

        .user-name {
          color: #f1f1f1;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.3;
        }

        .user-role {
          color: #F26F21;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          line-height: 1.3;
        }

        .ar-footer {
          position: relative;
          z-index: 2;
          text-align: center;
          padding: 20px;
          color: #414348;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 1px;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 10;
          background: rgba(0,0,0,0.65);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          backdrop-filter: blur(5px);
        }

        .modal-box {
          width: 100%;
          max-width: 560px;
          max-height: 90vh;
          overflow-y: auto;
          background: linear-gradient(145deg, rgba(23,25,29,0.98), rgba(14,16,19,0.98));
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          box-shadow: 0 28px 80px rgba(0,0,0,0.5);
        }

        .modal-header {
          padding: 22px 24px;
          border-bottom: 1px solid rgba(255,255,255,0.07);
        }

        .modal-header h2 {
          margin: 10px 0 6px;
          color: #f4f4f4;
          font-size: 17px;
          font-weight: 700;
        }

        .modal-header p {
          margin: 0;
          color: #85878b;
          font-size: 11px;
        }

        .modal-close {
          position: absolute;
          top: 18px;
          right: 20px;
          width: 32px;
          height: 32px;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 7px;
          background: rgba(255,255,255,0.025);
          color: #85878b;
          font-size: 19px;
          cursor: pointer;
        }

        .modal-header {
          position: relative;
        }

        .modal-body {
          padding: 22px 24px;
        }

        .detail-row {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }

        .detail-label {
          color: #F26F21;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .detail-value {
          color: #ededed;
          font-size: 13px;
          line-height: 1.5;
          white-space: pre-wrap;
        }

        /* ==================================================
           NOUVEAU : GALERIE PHOTOS
           ================================================== */
        .photo-gallery {
          display: grid;
          grid-template-columns: repeat(
            auto-fill,
            minmax(110px, 1fr)
          );
          gap: 8px;
        }

        .photo-thumb {
          display: block;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 6px;
          background: #101216;
          transition: border-color 0.2s ease;
        }

        .photo-thumb:hover {
          border-color: rgba(242,111,33,0.6);
        }

        .photo-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .detail-files {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .detail-file {
          padding: 8px 14px;
          border: 1px solid rgba(242,111,33,0.3);
          border-radius: 6px;
          background: rgba(242,111,33,0.06);
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
        }

        .detail-file:hover {
          background: rgba(242,111,33,0.12);
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding: 18px 24px;
          border-top: 1px solid rgba(255,255,255,0.07);
          flex-wrap: wrap;
        }

        .modal-cancel,
        .modal-delete,
        .modal-edit {
          padding: 10px 20px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
        }

        .modal-cancel {
          background: transparent;
          color: #85878b;
          border: 1px solid rgba(255,255,255,0.1);
        }

        .modal-cancel:hover {
          color: #f1f1f1;
        }

        .modal-edit {
          background: rgba(242,111,33,0.1);
          color: #F26F21;
          border: 1px solid rgba(242,111,33,0.3);
        }

        .modal-edit:hover {
          background: rgba(242,111,33,0.18);
          border-color: rgba(242,111,33,0.5);
        }

        .modal-delete {
          background: rgba(220,70,70,0.12);
          color: #e88989;
          border: 1px solid rgba(220,70,70,0.3);
        }

        .modal-delete:hover:not(:disabled) {
          background: rgba(220,70,70,0.2);
        }

        .modal-delete:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 700px) {
          .ar-header {
            height: 82px;
            padding: 0 20px;
          }

          .hosch-logo {
            width: 100px;
            max-height: 48px;
          }

          .header-title {
            display: none;
          }

          .ar-main {
            padding: 32px 20px 120px;
          }

          .back-link,
          .ar-top,
          .ar-filters,
          .ar-count,
          .ar-list,
          .loading-text {
            padding-left: 0;
          }

          .error-message {
            margin-left: 0;
          }

          .ar-title {
            font-size: 20px;
          }

          .ar-row {
            flex-wrap: wrap;
          }

          .ar-row-dates {
            align-items: flex-start;
            text-align: left;
          }

          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
            padding: 8px 14px 8px 8px;
          }

          .month-filter {
            width: 100%;
            max-width: 340px;
          }

          .month-filter select {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

export default Archives;