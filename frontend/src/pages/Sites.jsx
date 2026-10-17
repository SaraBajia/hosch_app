import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';
import jorfLasfarImage from '../assets/jorf_lasfar.jpeg';
import daouiImage from '../assets/daoui.jpeg';
import safiecImage from '../assets/safiec.jpeg';
import taqaImage from '../assets/taqa.jpeg';
import holcimImage from '../assets/holcim.jpeg';
import ImageUploadField from '../components/ImageUploadField';
import { uploadImage, getImageUrl } from '../utils/imageUpload';

function Sites() {
  const navigate = useNavigate();

  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [newSiteImageFile, setNewSiteImageFile] = useState(null);
  const [removeSiteImage, setRemoveSiteImage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const user = JSON.parse(
    localStorage.getItem('user') ||
      '{"nom": "Sara El Baji", "role": "admin"}'
  );

  const isAdmin = user.role === 'admin';

  useEffect(() => {
    fetchSites();
  }, []);

  const fetchSites = async () => {
    setLoading(true);

    try {
      const res = await api.get('/societes');

      const order = [
        'JORF LASFAR',
        'DAOUI',
        'SAFIEC',
        'TAQA',
        'HOLCIM'
      ];

      const sortedSites = [...(res.data || [])].sort((a, b) => {
        const indexA = order.indexOf(
          a.nom?.trim().toUpperCase()
        );

        const indexB = order.indexOf(
          b.nom?.trim().toUpperCase()
        );

        if (indexA !== -1 && indexB !== -1) {
          return indexA - indexB;
        }

        if (indexA !== -1) return -1;
        if (indexB !== -1) return 1;

        return a.nom.localeCompare(b.nom);
      });

      const initialSites = [
        { id: 1, nom: 'JORF LASFAR' },
        { id: 2, nom: 'DAOUI' },
        { id: 3, nom: 'SAFIEC' },
        { id: 4, nom: 'TAQA' },
        { id: 5, nom: 'HOLCIM' }
      ];

      setSites(
        res.data && res.data.length > 0
          ? sortedSites
          : initialSites
      );

    } catch (err) {
      const initialSites = [
        { id: 1, nom: 'JORF LASFAR' },
        { id: 2, nom: 'DAOUI' },
        { id: 3, nom: 'SAFIEC' },
        { id: 4, nom: 'TAQA' },
        { id: 5, nom: 'HOLCIM' }
      ];

      setSites(initialSites);

      console.warn(
        'Impossible de charger les sites via API, utilisation des données par défaut.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // AJOUT
  // ==================================================

  const openAddModal = () => {
    setEditingSite(null);
    setNewSiteName('');
    setNewSiteImageFile(null);
    setRemoveSiteImage(false);
    setError('');
    setShowModal(true);
  };

  // ==================================================
  // MODIFICATION
  // ==================================================

  const openEditModal = (site) => {
    if (!isAdmin) return;
    setEditingSite(site);
    setNewSiteName(site.nom || '');
    setNewSiteImageFile(null);
    setRemoveSiteImage(false);
    setError('');
    setShowModal(true);
  };

  // ==================================================
  // FERMER MODAL
  // ==================================================

  const closeModal = () => {
    if (adding) return;

    setShowModal(false);
    setEditingSite(null);
    setNewSiteName('');
    setNewSiteImageFile(null);
    setRemoveSiteImage(false);
    setError('');
  };

  // ==================================================
  // AJOUT / MODIFICATION SITE
  // ==================================================

  const handleAddSite = async (e) => {
    e.preventDefault();
    if (editingSite && !isAdmin) return;

    if (!newSiteName.trim()) return;

    setAdding(true);
    setError('');

    try {
      // IMAGE DE FOND
      // - nouvelle image choisie  => upload
      // - image retiree           => null
      // - sinon                   => image actuelle conservee
      let imageUrl = editingSite
        ? (editingSite.logo_url || null)
        : null;

      if (removeSiteImage) {
        imageUrl = null;
      }

      if (newSiteImageFile) {
        imageUrl = await uploadImage(newSiteImageFile);
      }

      // MODIFICATION
      if (editingSite) {
        await api.put(`/societes/${editingSite.id}`, {
          nom: newSiteName.trim(),
          logo_url: imageUrl
        });
      }

      // AJOUT
      else {
        await api.post('/societes', {
          nom: newSiteName.trim(),
          logo_url: imageUrl
        });
      }

      setNewSiteName('');
      setNewSiteImageFile(null);
      setRemoveSiteImage(false);
      setEditingSite(null);
      setShowModal(false);

      fetchSites();

    } catch (err) {
      setError(
        editingSite
          ? 'Erreur lors de la modification du site.'
          : "Erreur lors de l'ajout du site."
      );
    } finally {
      setAdding(false);
    }
  };

  // ==================================================
  // SUPPRIMER SITE
  // ==================================================

  const handleDeleteSite = async (site) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le site "${site.nom}" ?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/societes/${site.id}`);

      setSites((prev) =>
        prev.filter((item) => item.id !== site.id)
      );

    } catch (err) {
      setError(
        'Erreur lors de la suppression du site.'
      );
    }
  };

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // ============================================================
  // RECHERCHE
  // ============================================================
  const normalizeText = (text) =>
    String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();

  const normalizedSearch = normalizeText(searchTerm);

  const filteredSites = normalizedSearch
    ? sites.filter((item) =>
        normalizeText(item.nom).includes(normalizedSearch)
      )
    : sites;

  return (
    <div className="sites-page">

      <div className="background-grid"></div>

      {/* ==================================================
          HEADER
          ================================================== */}

      <header className="sites-header">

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

      {/* ==================================================
          MAIN
          ================================================== */}

      <div className="sites-content-aligner">

        <main className="sites-main">

          {/* ==================================================
              TOP
              ================================================== */}

          <div className="sites-top">

            <div>

              <p className="sites-label">
                GESTION DES SITES
              </p>

              <h1 className="sites-title">
                Sélectionnez un site
              </h1>

            </div>

            {/* ==================================================
                TOP ACTIONS
                ================================================== */}

            <div className="sites-top-actions">

              {/* ==================================================
                  DOCUMENTS
                  Interface indépendante des sites
                  ================================================== */}

              <button
                className="documents-button"
                onClick={() => navigate('/documents')}
              >

                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >

                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />

                  <polyline points="14 2 14 8 20 8" />

                  <line
                    x1="8"
                    y1="13"
                    x2="16"
                    y2="13"
                  />

                  <line
                    x1="8"
                    y1="17"
                    x2="16"
                    y2="17"
                  />

                  <line
                    x1="8"
                    y1="9"
                    x2="10"
                    y2="9"
                  />

                </svg>

                Documents

              </button>

              {/* ==================================================
                  AJOUTER UN SITE
                  ================================================== */}

              {true && (

                <button
                  className="add-button"
                  onClick={openAddModal}
                >

                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >

                    <path d="M12 5v14" />

                    <path d="M5 12h14" />

                  </svg>

                  Ajouter un site

                </button>

              )}

            </div>

          </div>

          {/* ==================================================
              RECHERCHE
          ================================================== */}

          <div className="list-search-bar">
            <svg
              className="list-search-icon"
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>

            <input
              type="text"
              className="list-search-input"
              placeholder="Rechercher un site..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchTerm('');
              }}
              autoComplete="off"
              spellCheck={false}
            />

            {searchTerm && (
              <button
                type="button"
                className="list-search-clear"
                onClick={() => setSearchTerm('')}
                title="Effacer la recherche"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6L6 18" />
                  <path d="M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* ==================================================
              ERROR
              ================================================== */}

          {error && (

            <div className="error-message">

              <span>!</span>

              {error}

            </div>

          )}

          {/* ==================================================
              LOADING
              ================================================== */}

          {loading ? (

            <p className="loading-text">
              Chargement...
            </p>

          ) : (

            <div className="sites-grid">

              {filteredSites.map((site) => {

                const siteName =
                  site.nom?.trim().toUpperCase();

                const isJorfLasfar =
                  siteName === 'JORF LASFAR';

                const isDaoui =
                  siteName === 'DAOUI';

                const isSafiec =
                  siteName === 'SAFIEC';

                const isTaqa =
                  siteName === 'TAQA';

                const isHolcim =
                  siteName === 'HOLCIM';

                // Image ajoutee par l'utilisateur (prioritaire)
                const customImage = site.logo_url
                  ? getImageUrl(site.logo_url)
                  : '';

                return (

                  <div
                    key={site.id}

                    className={`site-card ${
                      customImage
                        ? 'site-card-custom'
                        : ''
                    } ${
                      isJorfLasfar
                        ? 'site-card-jorf'
                        : isDaoui
                        ? 'site-card-daoui'
                        : isSafiec
                        ? 'site-card-safiec'
                        : isTaqa
                        ? 'site-card-taqa'
                        : isHolcim
                        ? 'site-card-holcim'
                        : ''
                    }`}

                    style={
                      customImage
                        ? {
                            '--site-background-image':
                              `url("${customImage}")`
                          }
                        : isJorfLasfar
                        ? {
                            '--site-background-image':
                              `url(${jorfLasfarImage})`
                          }
                        : isDaoui
                        ? {
                            '--site-background-image':
                              `url(${daouiImage})`
                          }
                        : isSafiec
                        ? {
                            '--site-background-image':
                              `url(${safiecImage})`
                          }
                        : isTaqa
                        ? {
                            '--site-background-image':
                              `url(${taqaImage})`
                          }
                        : isHolcim
                        ? {
                            '--site-background-image':
                              `url(${holcimImage})`
                          }
                        : undefined
                    }
                  >

                    {/* ==================================================
                        SITE CONTENT
                        ================================================== */}

                    <div
                      className="site-card-content"

                      onClick={() =>
                        navigate(
                          `/sites/${site.id}/node`,
                          {
                            state: {
                              siteName: site.nom
                            }
                          }
                        )
                      }
                    >

                      <div className="site-icon">

                        <svg
                          viewBox="0 0 24 24"
                          width="24"
                          height="24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >

                          <path d="M3 21h18" />

                          <path d="M5 21V7l8-4v18" />

                          <path d="M19 21V11l-6-4" />

                        </svg>

                      </div>

                      <h3>
                        {site.nom}
                      </h3>

                      <span className="site-arrow">
                        →
                      </span>

                    </div>

                    {/* ==================================================
                        ACTIONS
                        ================================================== */}

                    <div className="card-actions">

                      {isAdmin && (
                        <button
                          className="card-action"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(site);
                          }}
                        >
                          Modifier
                        </button>
                      )}

                      {isAdmin && (

                        <button
                          className="card-action danger"

                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSite(site);
                          }}
                        >
                          Supprimer
                        </button>

                      )}

                    </div>

                  </div>

                );
              })}

              {sites.length > 0 &&
                filteredSites.length === 0 && (
                  <p className="empty-text">
                    Aucun résultat pour « {searchTerm} ».
                  </p>
                )}

              {sites.length === 0 && !loading && (

                <p className="empty-text">
                  Aucun site pour le moment.
                </p>

              )}

            </div>

          )}

        </main>

      </div>

      {/* ==================================================
          FOOTER
          ================================================== */}

      <footer className="sites-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      {/* ==================================================
          MODAL
          ================================================== */}

      {showModal && (

        <div
          className="modal-overlay"
          onClick={closeModal}
        >

          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >

            <h2>

              {editingSite
                ? 'Modifier le site'
                : 'Ajouter un nouveau site'}

            </h2>

            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}

            <form onSubmit={handleAddSite}>

              <input
                type="text"
                value={newSiteName}

                onChange={(e) =>
                  setNewSiteName(e.target.value)
                }

                placeholder="Nom du site (ex: NOUVEAU SITE)"

                autoFocus
                autoComplete="off"
              />

              {/* IMAGE DE FOND DE LA CARTE */}

              <ImageUploadField
                file={newSiteImageFile}
                currentUrl={
                  removeSiteImage
                    ? ''
                    : editingSite?.logo_url
                    ? getImageUrl(editingSite.logo_url)
                    : ''
                }
                onChange={(file) => {
                  setNewSiteImageFile(file);
                  setRemoveSiteImage(false);
                }}
                onRemove={() => {
                  setNewSiteImageFile(null);
                  setRemoveSiteImage(true);
                }}
                onError={setError}
                disabled={adding}
              />

              <div className="modal-actions">

                <button
                  type="button"
                  className="modal-cancel"
                  onClick={closeModal}
                  disabled={adding}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="modal-confirm"
                  disabled={adding}
                >

                  {adding
                    ? (
                        editingSite
                          ? 'Enregistrement...'
                          : 'Ajout...'
                      )
                    : (
                        editingSite
                          ? 'Enregistrer'
                          : 'Ajouter'
                      )}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* ==================================================
          CSS
          ================================================== */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        .sites-page {
          min-height: 100vh;

          position: relative;

          overflow: hidden;

          background:
            radial-gradient(
              circle at 50% 15%,
              rgba(242,111,33,0.05),
              transparent 32%
            ),
            linear-gradient(
              135deg,
              #090a0c 0%,
              #0d0f12 45%,
              #08090b 100%
            );

          color: #f1f1f1;

          font-family:
            Inter,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }

        /* ==================================================
           BACKGROUND GRID
           ================================================== */

        .background-grid {
          position: absolute;

          inset: 0;

          pointer-events: none;

          opacity: 0.4;

          background-image:
            linear-gradient(
              rgba(255,255,255,0.045) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255,255,255,0.045) 1px,
              transparent 1px
            );

          background-size: 42px 42px;

          mask-image:
            linear-gradient(
              to bottom,
              black 0%,
              black 40%,
              transparent 100%
            );

          -webkit-mask-image:
            linear-gradient(
              to bottom,
              black 0%,
              black 40%,
              transparent 100%
            );
        }

        /* ==================================================
           HEADER
           ================================================== */

        .sites-header {
          position: relative;

          z-index: 2;

          height: 96px;

          padding: 0 58px;

          display: flex;

          align-items: center;

          justify-content: space-between;

          border-bottom:
            1px solid rgba(255,255,255,0.07);

          background:
            rgba(7,8,10,0.72);

          backdrop-filter: blur(12px);
        }

        .brand-area {
          display: flex;

          align-items: center;
        }

        .hosch-logo {
          width: 126px;

          height: auto;

          max-height: 60px;

          object-fit: contain;

          display: block;
        }

        .header-right {
          display: flex;

          align-items: center;

          gap: 20px;
        }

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

          border:
            1px solid rgba(255,255,255,0.1);

          border-radius: 8px;

          background: transparent;

          color: #85878b;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .logout-button:hover {
          color: #e88989;

          border-color:
            rgba(220,70,70,0.3);

          background:
            rgba(220,70,70,0.06);
        }

        /* ==================================================
           CONTENT
           ================================================== */

        .sites-content-aligner {
          max-width: 1200px;

          margin: 0 auto;

          position: relative;
        }

        .sites-main {
          position: relative;

          z-index: 1;

          padding:
            48px
            24px
            100px
            24px;
        }

        .sites-top {
          display: flex;

          align-items: flex-end;

          justify-content: space-between;

          margin-bottom: 40px;

          flex-wrap: wrap;

          gap: 16px;

          padding-left: 44px;
        }

        .sites-label {
          color: #F26F21;

          font-size: 11px;

          font-weight: 700;

          letter-spacing: 3px;

          margin:
            0 0 8px;
        }

        .sites-title {
          color: #f4f4f4;

          font-size: 28px;

          font-weight: 800;

          margin: 0;

          letter-spacing: -0.5px;
        }

        /* ==================================================
           TOP ACTIONS
           ================================================== */

        .sites-top-actions {
          display: flex;

          align-items: center;

          gap: 10px;
        }

        /* ==================================================
           DOCUMENTS BUTTON
           ================================================== */

        .documents-button {
          display: flex;

          align-items: center;

          gap: 8px;

          padding:
            12px
            20px;

          background:
            rgba(23,25,29,0.9);

          color: #d5d5d5;

          border:
            1px solid rgba(255,255,255,0.12);

          border-radius: 8px;

          font-size: 12px;

          font-weight: 800;

          letter-spacing: 0.5px;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .documents-button:hover {
          color: #F26F21;

          border-color:
            rgba(242,111,33,0.4);

          background:
            rgba(242,111,33,0.06);

          box-shadow:
            0 8px 24px
            rgba(242,111,33,0.08);
        }

        .documents-button svg {
          flex-shrink: 0;
        }

        /* ==================================================
           ADD BUTTON
           ================================================== */

        .add-button {
          display: flex;

          align-items: center;

          gap: 8px;

          padding:
            12px 22px;

          background: #F26F21;

          color: #111;

          border: none;

          border-radius: 8px;

          font-size: 12px;

          font-weight: 800;

          letter-spacing: 0.5px;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .add-button:hover {
          background: #ff7b2e;

          box-shadow:
            0 8px 24px
            rgba(242,111,33,0.18);
        }

        /* ==================================================
           ERROR
           ================================================== */

        .error-message {
          display: flex;

          align-items: center;

          gap: 9px;

          margin-bottom: 20px;

          padding:
            10px 12px;

          border:
            1px solid rgba(220,70,70,0.25);

          background:
            rgba(220,70,70,0.06);

          border-radius: 6px;

          color: #e88989;

          font-size: 12px;

          margin-left: 44px;
        }

        .error-message span {
          width: 18px;

          height: 18px;

          display: flex;

          align-items: center;

          justify-content: center;

          border-radius: 50%;

          background:
            rgba(220,70,70,0.2);

          font-weight: 700;
        }

        .loading-text,
        .empty-text {
          color: #5e6166;

          font-size: 13px;

          padding-left: 44px;
        }

        /* ==================================================
           SITES GRID
           ================================================== */

        .sites-grid {
          display: flex;

          flex-wrap: wrap;

          justify-content: flex-start;

          gap: 20px;

          padding-left: 44px;
        }

        /* ==================================================
           SITE CARD
           ================================================== */

        .site-card {
          position: relative;

          flex: 0 1 260px;

          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.9),
              rgba(14,16,19,0.9)
            );

          border:
            1px solid rgba(255,255,255,0.075);

          border-radius: 10px;

          overflow: hidden;

          transition:
            all 0.25s ease;
        }

        .site-card:hover {
          border-color:
            rgba(242,111,33,0.4);

          transform:
            translateY(-3px);

          box-shadow:
            0 12px 30px
            rgba(0,0,0,0.35);
        }

        /* ==================================================
           IMAGES
           ================================================== */

        .site-card-jorf::before,
        .site-card-daoui::before,
        .site-card-safiec::before,
        .site-card-taqa::before,
        .site-card-holcim::before,
        .site-card-custom::before {
          content: "";

          position: absolute;

          inset: -10px;

          background-image:
            var(--site-background-image);

          background-size: cover;

          background-position: center;

          filter: blur(0.6px);

          transform: scale(1.02);

          opacity: 0.90;

          z-index: 0;

          transition:
            opacity 0.25s ease,
            transform 0.25s ease;
        }

        /* ==================================================
           OVERLAY SOMBRE
           ================================================== */

        .site-card-jorf::after,
        .site-card-daoui::after,
        .site-card-safiec::after,
        .site-card-taqa::after,
        .site-card-holcim::after,
        .site-card-custom::after {
          content: "";

          position: absolute;

          inset: 0;

          background:
            linear-gradient(
              145deg,
              rgba(7,9,11,0.25),
              rgba(7,9,11,0.48)
            );

          z-index: 1;

          pointer-events: none;

          transition:
            background 0.25s ease;
        }

        /* ==================================================
           HOVER IMAGE
           ================================================== */

        .site-card-jorf:hover::before,
        .site-card-daoui:hover::before,
        .site-card-safiec:hover::before,
        .site-card-taqa:hover::before,
        .site-card-holcim:hover::before,
        .site-card-custom:hover::before {
          opacity: 0.96;

          transform: scale(1.04);
        }

        .site-card-jorf:hover::after,
        .site-card-daoui:hover::after,
        .site-card-safiec:hover::after,
        .site-card-taqa:hover::after,
        .site-card-holcim:hover::after,
        .site-card-custom:hover::after {
          background:
            linear-gradient(
              145deg,
              rgba(7,9,11,0.20),
              rgba(7,9,11,0.40)
            );
        }

        /* ==================================================
           CARD CONTENT
           ================================================== */

        .site-card-content {
          position: relative;

          z-index: 2;

          padding:
            28px
            24px
            20px;

          cursor: pointer;
        }

        .site-icon {
          width: 44px;

          height: 44px;

          display: flex;

          align-items: center;

          justify-content: center;

          color: #F26F21;

          border:
            1px solid rgba(242,111,33,0.28);

          background:
            rgba(10,10,10,0.42);

          border-radius: 8px;

          margin-bottom: 18px;
        }

        .site-card h3 {
          margin: 0;

          color: #f4f4f4;

          font-size: 16px;

          font-weight: 700;

          letter-spacing: 0.5px;

          text-shadow:
            0 2px 8px
            rgba(0,0,0,0.7);
        }

        .site-arrow {
          position: absolute;

          top: 24px;

          right: 22px;

          color: #d0d0d0;

          font-size: 16px;

          transition:
            all 0.2s ease;

          text-shadow:
            0 2px 8px
            rgba(0,0,0,0.7);
        }

        .site-card:hover .site-arrow {
          color: #F26F21;

          transform:
            translateX(3px);
        }

        /* ==================================================
           ACTIONS
           ================================================== */

        .card-actions {
          position: relative;

          z-index: 2;

          display: flex;

          gap: 8px;

          padding:
            0
            24px
            20px;
        }

        .card-action {
          flex: 1;

          height: 34px;

          border:
            1px solid rgba(255,255,255,0.09);

          border-radius: 6px;

          background:
            rgba(10,10,10,0.35);

          color: #85878b;

          font-size: 10px;

          font-weight: 700;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .card-action:hover {
          color: #F26F21;

          border-color:
            rgba(242,111,33,0.3);

          background:
            rgba(242,111,33,0.05);
        }

        .card-action.danger:hover {
          color: #e88989;

          border-color:
            rgba(220,70,70,0.3);

          background:
            rgba(220,70,70,0.05);
        }

        /* ==================================================
           USER INFO
           ================================================== */

        .user-info-block-reference {
          position: fixed;

          left: 24px;

          bottom: 24px;

          z-index: 3;

          display: flex;

          align-items: center;

          gap: 10px;

          padding:
            10px
            16px
            10px
            10px;

          background:
            rgba(23,25,29,0.9);

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 10px;

          backdrop-filter:
            blur(10px);
        }

        .user-avatar-reference {
          width: 34px;

          height: 34px;

          flex-shrink: 0;

          display: flex;

          align-items: center;

          justify-content: center;

          border-radius: 50%;

          background:
            rgba(242,111,33,0.12);

          border:
            1px solid rgba(242,111,33,0.3);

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

        /* ==================================================
           FOOTER
           ================================================== */

        .sites-footer {
          position: relative;

          z-index: 2;

          text-align: center;

          padding: 20px;

          color: #414348;

          font-size: 9px;

          font-weight: 600;

          letter-spacing: 1px;
        }

        /* ==================================================
           MODAL
           ================================================== */

        .modal-overlay {
          position: fixed;

          inset: 0;

          z-index: 10;

          background:
            rgba(0,0,0,0.65);

          display: flex;

          align-items: center;

          justify-content: center;

          padding: 20px;
        }

        .modal-box {
          width: 100%;

          max-width: 380px;

          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.98),
              rgba(14,16,19,0.98)
            );

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 10px;

          padding: 28px;

          box-shadow:
            0 28px 80px
            rgba(0,0,0,0.5);
        }

        .modal-box h2 {
          margin:
            0 0 20px;

          color: #f4f4f4;

          font-size: 16px;

          font-weight: 700;
        }

        .modal-box input {
          width: 100%;

          height: 44px;

          padding:
            0 14px;

          border:
            1px solid #292c31;

          border-radius: 6px;

          outline: none;

          background: #101216;

          color: #ededed;

          font-size: 13px;

          margin-bottom: 20px;
        }

        .modal-box input:focus {
          border-color:
            rgba(242,111,33,0.7);
        }

        .modal-box .error-message {
          margin-left: 0;
        }

        .modal-actions {
          display: flex;

          gap: 10px;

          justify-content: flex-end;
        }

        .modal-cancel,
        .modal-confirm {
          padding:
            10px
            20px;

          border-radius: 6px;

          font-size: 12px;

          font-weight: 700;

          cursor: pointer;

          border: none;
        }

        .modal-cancel {
          background: transparent;

          color: #85878b;

          border:
            1px solid rgba(255,255,255,0.1);
        }

        .modal-cancel:hover {
          color: #f1f1f1;
        }

        .modal-confirm {
          background: #F26F21;

          color: #111;
        }

        .modal-confirm:hover:not(:disabled) {
          background: #ff7b2e;
        }

        .modal-confirm:disabled {
          opacity: 0.6;

          cursor: not-allowed;
        }

        /* ==================================================
           RESPONSIVE
           ================================================== */

        @media (max-width: 700px) {

          .sites-header {
            height: 82px;

            padding:
              0 20px;
          }

          .hosch-logo {
            width: 100px;

            max-height: 48px;
          }

          .header-title {
            display: none;
          }

          .sites-main {
            padding:
              32px
              20px
              120px;
          }

          .sites-top {
            padding-left: 0;
          }

          /* ==================================================
             TOP ACTIONS MOBILE
             ================================================== */

          .sites-top-actions {
            width: 100%;

            display: flex;

            flex-direction: column;

            align-items: stretch;
          }

          .documents-button,
          .add-button {
            width: 100%;

            justify-content: center;
          }

          .error-message {
            margin-left: 0;
          }

          .loading-text,
          .empty-text {
            padding-left: 0;
          }

          .sites-grid {
            padding-left: 0;

            gap: 16px;
          }

          .sites-title {
            font-size: 22px;
          }

          .site-card {
            flex: 1 1 100%;
          }

          .user-info-block-reference {
            left: 16px;

            bottom: 16px;

            padding:
              8px
              14px
              8px
              8px;
          }

        }

        /* ==================================================
           RECHERCHE
        ================================================== */

        .list-search-bar {
          position: relative;
          display: flex;
          align-items: center;
          max-width: 420px;
          margin: -16px 0 28px 44px;
        }

        .list-search-icon {
          position: absolute;
          left: 14px;
          color: #6d7076;
          pointer-events: none;
        }

        .list-search-input {
          width: 100%;
          height: 44px;
          padding: 0 42px 0 40px;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          background: rgba(17,19,23,0.8);
          color: #e9e9e9;
          font-size: 12px;
          font-family: inherit;
          outline: none;
          transition: all 0.2s ease;
        }

        .list-search-input::placeholder {
          color: #55585d;
        }

        .list-search-input:focus {
          border-color: rgba(242,111,33,0.5);
          box-shadow: 0 0 0 3px rgba(242,111,33,0.08);
        }

        .list-search-clear {
          position: absolute;
          right: 8px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          background: transparent;
          color: #85878b;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .list-search-clear:hover {
          color: #e88989;
          border-color: rgba(220,70,70,0.3);
          background: rgba(220,70,70,0.06);
        }

        @media (max-width: 700px) {
          .list-search-bar {
            max-width: 100%;
            margin: -8px 0 24px 0;
          }
        }

      `}</style>

    </div>
  );
}

export default Sites;