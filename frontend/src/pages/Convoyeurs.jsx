import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';
import ImageUploadField from '../components/ImageUploadField';
import { uploadImage, getImageUrl } from '../utils/imageUpload';

// ConvoyeursList affiche les convoyeurs rattaches a un node terminal
// (societe_id + branch_id).
// Le design reprend integralement celui d'Explorer.jsx.
// La logique respecte la hierarchie recursive des nodes.
function ConvoyeursList() {
  const navigate = useNavigate();
  const { siteId, '*': splat } = useParams();
  const location = useLocation();

  // ======================================================
  // HIÉRARCHIE
  // ======================================================
  const pathSegments = splat
    ? splat.split('/').filter(Boolean)
    : [];

  const branchId =
    pathSegments.length > 0
      ? pathSegments[pathSegments.length - 1]
      : null;

  // ======================================================
  // UTILISATEUR
  // ======================================================
  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );

  const isAdmin = user.role === 'admin';

  // ======================================================
  // STATES
  // ======================================================
  const [siteName, setSiteName] = useState(
    location.state?.siteName || ''
  );

  const [nodeName, setNodeName] = useState(
    location.state?.nodeName ||
      location.state?.branchName ||
      ''
  );

  const [convoyeurs, setConvoyeurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(
    location.state?.openAddModal === true
  );

  const [newConvoyeurName, setNewConvoyeurName] =
    useState('');

  const [adding, setAdding] = useState(false);

  // Image de fond du convoyeur (ajout / modification)
  const [newConvoyeurImageFile, setNewConvoyeurImageFile] =
    useState(null);

  const [removeConvoyeurImage, setRemoveConvoyeurImage] =
    useState(false);

  // NOUVEAU : convoyeur en cours de modification
  // (null = on est en mode "ajout")
  const [editingConvoyeur, setEditingConvoyeur] =
    useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Vider la recherche quand on change de niveau
  useEffect(() => {
    setSearchTerm('');
  }, [siteId, splat]);

  // ======================================================
  // CHARGER INFORMATIONS DU SITE
  // ======================================================
  const fetchSiteName = async () => {
    try {
      if (siteName) {
        return;
      }

      const response = await api.get('/societes');

      const sites = Array.isArray(response.data)
        ? response.data
        : [];

      const site = sites.find(
        (item) =>
          String(item.id) === String(siteId)
      );

      if (site) {
        setSiteName(site.nom);
      }
    } catch (err) {
      console.error(
        'Erreur chargement site :',
        err
      );
    }
  };

  // ======================================================
  // CHARGER NOM DU NODE
  // ======================================================
  const fetchNodeName = async () => {
    try {
      // --------------------------------------------------
      // SITE
      // --------------------------------------------------
      if (!branchId) {
        if (siteName) {
          setNodeName(siteName);
        }
        return;
      }

      // --------------------------------------------------
      // BLOCK / SOUS-BLOCK / SOUS-SOUS-BLOCK...
      // --------------------------------------------------
      const response = await api.get(
        `/branches/${branchId}`
      );

      if (response.data?.nom) {
        setNodeName(response.data.nom);
      }
    } catch (err) {
      console.error(
        'Erreur chargement node :',
        err
      );
    }
  };

  // ======================================================
  // CHARGER CONVOYEURS
  // ======================================================
  const fetchConvoyeurs = async () => {
    try {
      setLoading(true);
      setError('');

      const branchParam = branchId
        ? branchId
        : 'null';

      const response = await api.get(
        `/convoyeurs?societe_id=${siteId}&branch_id=${branchParam}`
      );

      setConvoyeurs(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      console.error(
        'Erreur GET convoyeurs :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Impossible de charger les convoyeurs.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // INITIALISATION
  // ======================================================
  useEffect(() => {
    fetchSiteName();
    fetchNodeName();
    fetchConvoyeurs();
  }, [
    siteId,
    branchId,
  ]);

  // ======================================================
  // OUVRIR AUTOMATIQUEMENT LE MODAL
  // ======================================================
  useEffect(() => {
    if (
      isAdmin &&
      location.state?.openAddModal === true
    ) {
      setShowModal(true);

      // On retire uniquement l'état temporaire
      // pour éviter de rouvrir le modal après refresh.
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, [location.state]);

  // ======================================================
  // OUVRIR MODAL EN MODE AJOUT
  // ======================================================
  const openAddModal = () => {
    setEditingConvoyeur(null);
    setNewConvoyeurName('');
    setNewConvoyeurImageFile(null);
    setRemoveConvoyeurImage(false);
    setError('');
    setShowModal(true);
  };

  // ======================================================
  // OUVRIR MODAL EN MODE MODIFICATION
  // ======================================================
  const openEditModal = (convoyeur) => {
    if (!isAdmin) return;
    setEditingConvoyeur(convoyeur);
    setNewConvoyeurName(convoyeur.nom || '');
    setNewConvoyeurImageFile(null);
    setRemoveConvoyeurImage(false);
    setError('');
    setShowModal(true);
  };

  // ======================================================
  // FERMER LE MODAL
  // ======================================================
  const closeModal = () => {
    if (adding) {
      return;
    }
    setShowModal(false);
    setEditingConvoyeur(null);
    setNewConvoyeurName('');
    setNewConvoyeurImageFile(null);
    setRemoveConvoyeurImage(false);
    setError('');
  };

  // ======================================================
  // AJOUTER / MODIFIER CONVOYEUR
  // ======================================================
  const handleAddConvoyeur = async (e) => {
    e.preventDefault();
    if (editingConvoyeur && !isAdmin) return;

    if (!newConvoyeurName.trim()) {
      return;
    }

    setAdding(true);
    setError('');

    try {
      // --------------------------------------------------
      // IMAGE DE FOND
      // - nouvelle image choisie => upload
      // - image retiree          => null
      // - sinon                  => image actuelle conservee
      // --------------------------------------------------
      let imageUrl = editingConvoyeur
        ? (editingConvoyeur.image_url || null)
        : null;

      if (removeConvoyeurImage) {
        imageUrl = null;
      }

      if (newConvoyeurImageFile) {
        imageUrl = await uploadImage(
          newConvoyeurImageFile
        );
      }

      // --------------------------------------------------
      // MODIFICATION
      // --------------------------------------------------
      if (editingConvoyeur) {
        const response = await api.put(
          `/convoyeurs/${editingConvoyeur.id}`,
          {
            nom: newConvoyeurName.trim(),
            schema_image_url:
              editingConvoyeur.schema_image_url ||
              null,
            qr_code_url:
              editingConvoyeur.qr_code_url ||
              null,
            image_url: imageUrl,
          }
        );

        setConvoyeurs((prev) =>
          prev.map((item) =>
            item.id === editingConvoyeur.id
              ? response.data
              : item
          )
        );
      }
      // --------------------------------------------------
      // AJOUT
      // --------------------------------------------------
      else {
        await api.post('/convoyeurs', {
          societe_id: Number(siteId),

          // IMPORTANT :
          // null si le node actuel est le site lui-même
          // sinon ID du block / sous-block actuel.
          branch_id: branchId
            ? Number(branchId)
            : null,

          nom: newConvoyeurName.trim(),
          image_url: imageUrl,
        });

        await fetchConvoyeurs();
      }

      setNewConvoyeurName('');
      setNewConvoyeurImageFile(null);
      setRemoveConvoyeurImage(false);
      setEditingConvoyeur(null);
      setShowModal(false);
    } catch (err) {
      console.error(
        'Erreur sauvegarde convoyeur :',
        err
      );

      setError(
        err.response?.data?.message ||
          "Erreur lors de l'enregistrement du convoyeur."
      );
    } finally {
      setAdding(false);
    }
  };

  // ======================================================
  // SUPPRIMER CONVOYEUR
  // ======================================================
  const handleDeleteConvoyeur = async (convoyeur) => {
    if (!isAdmin) {
      return;
    }

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le convoyeur "${convoyeur.nom}" ?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(
        `/convoyeurs/${convoyeur.id}`
      );

      setConvoyeurs((prev) =>
        prev.filter(
          (item) => item.id !== convoyeur.id
        )
      );
    } catch (err) {
      console.error(
        'Erreur suppression convoyeur :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors de la suppression du convoyeur.'
      );
    }
  };

  // ======================================================
  // LOGOUT
  // ======================================================
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // ======================================================
  // OUVRIR LES RAPPORTS DU CONVOYEUR
  // ======================================================
  const goToConvoyeur = (convoyeur) => {
    navigate(
      `/sites/${siteId}/convoyeur/${convoyeur.id}/reports`,
      {
        state: {
          // Nom du site
          siteName,

          // Nom du block / sous-block actuel
          // IMPORTANT : ce n'est PAS le nom du convoyeur
          nodeName,

          // Informations du convoyeur
          convoyeurId: convoyeur.id,
          convoyeurNom: convoyeur.nom,

          // Chemin hiérarchique actuel
          branchPath: splat || '',
        },
      }
    );
  };

  // ======================================================
  // OUVRIR LES ARCHIVES (rapports déjà enregistrés)
  // ======================================================
  const goToArchives = () => {
    navigate(
      `/sites/${siteId}/archives${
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

  // ======================================================
  // RETOUR
  // ======================================================
  const goBack = () => {
    const parentPath = pathSegments
      .slice(0, -1)
      .join('/');

    navigate(
      `/sites/${siteId}/blocks${
        parentPath
          ? `/${parentPath}`
          : ''
      }`,
      {
        state: {
          siteName,
          nodeName,
        },
      }
    );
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

  const filteredConvoyeurs = normalizedSearch
    ? convoyeurs.filter((item) =>
        normalizeText(item.nom).includes(normalizedSearch)
      )
    : convoyeurs;

  // ======================================================
  // RENDER
  // ======================================================
  return (
    <div className="ex-page">
      <div className="background-grid"></div>

      <header className="ex-header">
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

      <div className="ex-content-aligner">
        <main className="ex-main">

          {/* RETOUR */}
          <button
            className="back-link"
            onClick={goBack}
          >
            ← Retour à {nodeName || 'ce niveau'}
          </button>

          {/* TITRE */}
          <div className="ex-top">
            <div>
              <p className="ex-label">
                {siteName || 'SITE'}
              </p>

              <h1 className="ex-title">
                Convoyeurs de {nodeName || '...'}
              </h1>
            </div>

            <div className="ex-top-actions">
              <button
                className="archives-button"
                onClick={goToArchives}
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
                  <path d="M9 11H3v10h6z" />
                  <path d="M21 11h-6v10h6z" />
                  <path d="M12 3v18" />
                  <path d="M3 11l9-8 9 8" />
                </svg>
                Archives
              </button>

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
                    <path d="M12 5v14M5 12h14" />
                  </svg>

                  Ajouter un convoyeur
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
              placeholder="Rechercher un convoyeur..."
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

          {/* ERREUR */}
          {error && (
            <div className="error-message">
              <span>!</span>
              {error}
            </div>
          )}

          {/* CONTENU */}
          {loading ? (
            <p className="loading-text">
              Chargement...
            </p>
          ) : (
            <div className="ex-grid">
              {filteredConvoyeurs.map(
                (convoyeur) => (
                  <div
                    key={convoyeur.id}
                    className={`block-card ${
                      convoyeur.image_url
                        ? 'block-card-has-image'
                        : ''
                    }`}
                  >
                    {/* IMAGE — ARRIÈRE-PLAN DE TOUTE LA CARTE */}
                    {convoyeur.image_url && (
                      <div className="block-image-container">
                        <img
                          src={getImageUrl(
                            convoyeur.image_url
                          )}
                          alt={convoyeur.nom}
                          className="block-image"
                        />

                        <div className="block-image-overlay"></div>
                      </div>
                    )}

                    <div
                      className="block-card-content"
                      onClick={() =>
                        goToConvoyeur(
                          convoyeur
                        )
                      }
                    >
                      <div className="block-icon">
                        <svg
                          viewBox="0 0 24 24"
                          width="22"
                          height="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="2"
                            y="7"
                            width="20"
                            height="10"
                            rx="2"
                          />

                          <path d="M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />

                          <circle
                            cx="7"
                            cy="19"
                            r="1.6"
                          />

                          <circle
                            cx="17"
                            cy="19"
                            r="1.6"
                          />
                        </svg>
                      </div>

                      <h3>
                        {convoyeur.nom}
                      </h3>

                      <span className="block-arrow">
                        →
                      </span>
                    </div>

                    {/* NOUVEAU : ACTIONS */}
                    <div className="card-actions">
                      {isAdmin && (
                        <button
                          className="card-action"
                          onClick={() => openEditModal(convoyeur)}
                        >
                          Modifier
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          className="card-action danger"
                          onClick={() =>
                            handleDeleteConvoyeur(
                              convoyeur
                            )
                          }
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                )
              )}

              {convoyeurs.length > 0 &&
                filteredConvoyeurs.length === 0 && (
                  <p className="empty-text">
                    Aucun résultat pour « {searchTerm} ».
                  </p>
                )}

              {convoyeurs.length === 0 &&
                !loading && (
                  <p className="empty-text">
                    Aucun convoyeur disponible
                    pour ce niveau.

                    {isAdmin
                      ? ' Cliquez sur "Ajouter un convoyeur" pour en créer un.'
                      : ''}
                  </p>
                )}
            </div>
          )}
        </main>
      </div>

      {/* UTILISATEUR */}
      {/* FOOTER */}
      <footer className="ex-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      {/* ==================================================
          MODAL AJOUT / MODIFICATION CONVOYEUR
      ================================================== */}
      {showModal && (
        <div
          className="modal-overlay"
          onClick={closeModal}
        >
          <div
            className="modal-box"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <h2>
              {editingConvoyeur
                ? 'Modifier le convoyeur'
                : 'Ajouter un nouveau convoyeur'}
            </h2>

            <p className="modal-context">
              Sous : {nodeName}
            </p>

            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}

            <form
              onSubmit={
                handleAddConvoyeur
              }
            >
              <input
                type="text"
                value={
                  newConvoyeurName
                }
                onChange={(e) =>
                  setNewConvoyeurName(
                    e.target.value
                  )
                }
                placeholder="Nom du convoyeur (ex: D31)"
                autoFocus
                autoComplete="off"
              />

              {/* IMAGE DE FOND DE LA CARTE */}
              <ImageUploadField
                file={newConvoyeurImageFile}
                currentUrl={
                  removeConvoyeurImage
                    ? ''
                    : editingConvoyeur?.image_url
                    ? getImageUrl(
                        editingConvoyeur.image_url
                      )
                    : ''
                }
                onChange={(file) => {
                  setNewConvoyeurImageFile(file);
                  setRemoveConvoyeurImage(false);
                }}
                onRemove={() => {
                  setNewConvoyeurImageFile(null);
                  setRemoveConvoyeurImage(true);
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
                    ? editingConvoyeur
                      ? 'Enregistrement...'
                      : 'Ajout...'
                    : editingConvoyeur
                    ? 'Enregistrer'
                    : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        * { box-sizing: border-box; }

        .ex-page {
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

        .ex-header {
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

        .ex-content-aligner {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
        }

        .ex-main {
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

        .back-link:hover {
          color: #F26F21;
        }

        .ex-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 40px;
          flex-wrap: wrap;
          gap: 16px;
          padding-left: 44px;
        }

        .ex-label {
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 3px;
          margin: 0 0 8px;
        }

        .ex-title {
          color: #f4f4f4;
          font-size: 28px;
          font-weight: 800;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .ex-top-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .archives-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 20px;
          background: rgba(255,255,255,0.025);
          color: #c8c9cb;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .archives-button:hover {
          color: #F26F21;
          border-color: rgba(242,111,33,0.35);
          background: rgba(242,111,33,0.05);
        }

        .add-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 22px;
          background: #F26F21;
          color: #111;
          border: none;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.5px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .add-button:hover {
          background: #ff7b2e;
          box-shadow: 0 8px 24px rgba(242,111,33,0.18);
        }

        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 20px;
          padding: 10px 12px;
          border: 1px solid rgba(220,70,70,0.25);
          background: rgba(220,70,70,0.06);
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
          background: rgba(220,70,70,0.2);
          font-weight: 700;
        }

        .loading-text,
        .empty-text {
          color: #5e6166;
          font-size: 13px;
          padding-left: 44px;
        }

        .ex-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: 20px;
          padding-left: 44px;
        }

        .block-card {
          position: relative;
          flex: 0 1 260px;
          background: linear-gradient(145deg, rgba(23,25,29,0.9), rgba(14,16,19,0.9));
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          overflow: hidden;
          transition: all 0.25s ease;
        }

        .block-card:hover {
          border-color: rgba(242,111,33,0.4);
          transform: translateY(-3px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.35);
        }

        /* IMAGE DE FOND — COUVRE TOUTE LA CARTE
           (meme rendu que les blocks : flou 0.6px, opacite 0.90, voile sombre) */
        .block-image-container {
          position: absolute;
          inset: 0;
          z-index: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }

        .block-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
          opacity: 0.90;
          filter: blur(0.6px);
          transform: scale(1.01);
          transition: transform 0.35s ease, opacity 0.35s ease;
        }

        .block-image-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to bottom, rgba(7,9,11,0.22), rgba(7,9,11,0.48));
          transition: background 0.35s ease;
        }

        .block-card:hover .block-image {
          transform: scale(1.04);
          opacity: 0.96;
        }

        .block-card:hover .block-image-overlay {
          background: linear-gradient(to bottom, rgba(7,9,11,0.16), rgba(7,9,11,0.40));
        }

        .block-card-has-image .block-icon {
          background: rgba(10,11,13,0.65);
          backdrop-filter: blur(4px);
        }

        .block-card-has-image h3 {
          text-shadow: 0 2px 8px rgba(0,0,0,0.6);
        }

        .block-card-has-image .block-arrow {
          color: #85878b;
        }

        .block-card-content {
          position: relative;
          z-index: 1;
          padding: 28px 24px 20px;
          cursor: pointer;
        }

        .block-icon {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border: 1px solid rgba(242,111,33,0.28);
          background: rgba(242,111,33,0.06);
          border-radius: 8px;
          margin-bottom: 18px;
        }

        .block-card h3 {
          margin: 0;
          color: #f4f4f4;
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .block-arrow {
          position: absolute;
          top: 24px;
          right: 22px;
          color: #45484d;
          font-size: 16px;
          transition: all 0.2s ease;
        }

        .block-card:hover .block-arrow {
          color: #F26F21;
          transform: translateX(3px);
        }

        /* NOUVEAU : ACTIONS MODIFIER / SUPPRIMER */
        .card-actions {
          position: relative;
          z-index: 3;
          display: flex;
          gap: 8px;
          padding: 0 24px 20px;
        }

        .block-card-has-image .card-action {
          background: rgba(10,11,13,0.52);
          backdrop-filter: blur(5px);
        }

        .card-action {
          flex: 1;
          height: 34px;
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 6px;
          background: rgba(255,255,255,0.025);
          color: #85878b;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .card-action:hover {
          color: #F26F21;
          border-color: rgba(242,111,33,0.3);
          background: rgba(242,111,33,0.05);
        }

        .card-action.danger:hover {
          color: #e88989;
          border-color: rgba(220,70,70,0.3);
          background: rgba(220,70,70,0.05);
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

        .ex-footer {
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
        }

        .modal-box {
          width: 100%;
          max-width: 380px;
          background: linear-gradient(145deg, rgba(23,25,29,0.98), rgba(14,16,19,0.98));
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          padding: 28px;
          box-shadow: 0 28px 80px rgba(0,0,0,0.5);
        }

        .modal-box h2 {
          margin: 0 0 6px;
          color: #f4f4f4;
          font-size: 16px;
          font-weight: 700;
        }

        .modal-context {
          margin: 0 0 18px;
          color: #85878b;
          font-size: 11px;
        }

        .modal-box input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border: 1px solid #292c31;
          border-radius: 6px;
          outline: none;
          background: #101216;
          color: #ededed;
          font-size: 13px;
          margin-bottom: 20px;
        }

        .modal-box input:focus {
          border-color: rgba(242,111,33,0.7);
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
          padding: 10px 20px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          border: none;
        }

        .modal-cancel {
          background: transparent;
          color: #85878b;
          border: 1px solid rgba(255,255,255,0.1);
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

        @media (max-width: 700px) {
          .ex-header {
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

          .ex-main {
            padding: 32px 20px 120px;
          }

          .back-link,
          .ex-top,
          .loading-text,
          .empty-text,
          .ex-grid {
            padding-left: 0;
          }

          .error-message {
            margin-left: 0;
          }

          .ex-title {
            font-size: 22px;
          }

          .ex-top-actions {
            width: 100%;
            flex-wrap: wrap;
          }

          .archives-button,
          .add-button {
            flex: 1;
            justify-content: center;
          }

          .block-card {
            flex: 1 1 100%;
          }

          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
            padding: 8px 14px 8px 8px;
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

export default ConvoyeursList;