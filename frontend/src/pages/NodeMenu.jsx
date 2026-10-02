import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';
import ImageUploadField from '../components/ImageUploadField';
import { uploadImage } from '../utils/imageUpload';
function NodeMenu() {
  const navigate = useNavigate();
  const { siteId, '*': splat } = useParams();
  const location = useLocation();
  // ============================================================
  // HIERARCHIE
  // ============================================================
  const pathSegments = splat
    ? splat.split('/').filter(Boolean)
    : [];
  // Le dernier ID est toujours le node actuel.
  //
  // Exemple :
  // /sites/1/node              => site
  // /sites/1/node/1            => PORT
  // /sites/1/node/1/12         => reprise
  // /sites/1/node/1/12/18      => niveau suivant
  const currentBranchId =
    pathSegments.length > 0
      ? pathSegments[pathSegments.length - 1]
      : null;
  const parentPath = pathSegments.slice(0, -1).join('/');
  // ============================================================
  // ETAT
  // ============================================================
  const [nodeName, setNodeName] = useState(
    location.state?.nodeName || ''
  );
  const [siteName, setSiteName] = useState(
    location.state?.siteName || ''
  );
  const [childrenCount, setChildrenCount] = useState(0);
  const [convoyeursCount, setConvoyeursCount] = useState(0);
  const [nodeLoading, setNodeLoading] = useState(true);
  const [nodeLoaded, setNodeLoaded] = useState(false);
  const [showMenu, setShowMenu] = useState(true);
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [newBlockName, setNewBlockName] = useState('');
  const [newBlockImageFile, setNewBlockImageFile] = useState(null);
  const [showAddConvoyeur, setShowAddConvoyeur] = useState(false);
  const [newConvoyeurName, setNewConvoyeurName] = useState('');
  const [newConvoyeurImageFile, setNewConvoyeurImageFile] =
    useState(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  // ============================================================
  // UTILISATEUR
  // ============================================================
  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );
  const isAdmin = user.role === 'admin';
  // ============================================================
  // RECUPERER LE NOM DU SITE
  // ============================================================
  const fetchSiteName = async () => {
    try {
      const res = await api.get('/societes');
      const sites = Array.isArray(res.data)
        ? res.data
        : [];
      const site = sites.find(
        (s) => String(s.id) === String(siteId)
      );
      if (site) {
        setSiteName(site.nom || '');
      }
    } catch (err) {
      console.error(
        'Erreur récupération du site :',
        err
      );
    }
  };
  // ============================================================
  // RECUPERER LE NODE ACTUEL
  // ============================================================
  const fetchNodeData = async () => {
    setNodeLoading(true);
    setNodeLoaded(false);
    setError('');
    try {
      // ========================================================
      // 1. RECUPERER LE NOM DU SITE
      // ========================================================
      let currentSiteName = siteName;
      if (!currentSiteName) {
        const sitesRes = await api.get('/societes');
        const sites = Array.isArray(sitesRes.data)
          ? sitesRes.data
          : [];
        const site = sites.find(
          (s) => String(s.id) === String(siteId)
        );
        if (site) {
          currentSiteName = site.nom || '';
          setSiteName(currentSiteName);
        }
      }
      // ========================================================
      // 2. DETERMINER LE NOM DU NODE
      // ========================================================
      if (currentBranchId) {
        // ------------------------------------------------------
        // NODE = BLOCK / SOUS-BLOCK / ETC.
        // ------------------------------------------------------
        const branchRes = await api.get(
          `/branches/${currentBranchId}`
        );
        const branch = branchRes.data || {};
        setNodeName(branch.nom || '');
        // Le nombre de convoyeurs reste disponible.
        setConvoyeursCount(
          Number(branch.convoyeurs_count) || 0
        );
      } else {
        // ------------------------------------------------------
        // NODE = SITE
        // ------------------------------------------------------
        setNodeName(currentSiteName || '');
        // Un site n'a pas de convoyeurs directement
        // dans la logique actuelle.
        setConvoyeursCount(0);
      }
      // ========================================================
      // 3. VERIFIER LES ENFANTS DIRECTS
      // ========================================================
      //
      // C'EST LA PARTIE IMPORTANTE.
      //
      // On ne dépend PLUS de children_count de
      // GET /branches/:id.
      //
      // On demande directement au backend :
      //
      // Site :
      // parent_branch_id = null
      //
      // PORT :
      // parent_branch_id = 1
      //
      // reprise :
      // parent_branch_id = 12
      //
      // etc.
      //
      // Ainsi on compte uniquement les enfants DIRECTS.
      // ========================================================
      const parentParam = currentBranchId
        ? Number(currentBranchId)
        : 'null';
      const branchesRes = await api.get(
        `/branches?societe_id=${siteId}&parent_branch_id=${parentParam}`
      );
      const directChildren = Array.isArray(branchesRes.data)
        ? branchesRes.data
        : [];
      // ========================================================
      // DEBUG TEMPORAIRE
      // ========================================================
      console.log(
        '================ NODE MENU ================'
      );
      console.log(
        'Site ID :',
        siteId
      );
      console.log(
        'Node actuel :',
        currentBranchId || 'SITE'
      );
      console.log(
        'Node name :',
        currentBranchId
          ? 'BLOCK'
          : 'SITE'
      );
      console.log(
        'Parent demandé :',
        parentParam
      );
      console.log(
        'Enfants directs reçus :',
        directChildren
      );
      console.log(
        'Nombre enfants directs :',
        directChildren.length
      );
      console.log(
        '==========================================='
      );
      // ========================================================
      // 4. STOCKER LE NOMBRE REEL D'ENFANTS
      // ========================================================
      setChildrenCount(directChildren.length);
      setNodeLoaded(true);
    } catch (err) {
      console.error(
        'Erreur récupération du node :',
        err
      );
      setChildrenCount(0);
      setConvoyeursCount(0);
      setNodeLoaded(false);
      setError(
        err.response?.data?.message ||
        'Impossible de récupérer les informations du node.'
      );
    } finally {
      setNodeLoading(false);
    }
  };
  // ============================================================
  // CHARGEMENT DU NODE
  // ============================================================
  useEffect(() => {
    fetchNodeData();
  }, [currentBranchId, siteId]);
  // ============================================================
  // AJOUTER UN BLOCK
  // ============================================================
  const openAddBlock = () => {
    setError('');
    setNewBlockName('');
    setNewBlockImageFile(null);
    setShowMenu(false);
    setShowAddBlock(true);
  };
  const closeAddBlock = () => {
    setNewBlockName('');
    setNewBlockImageFile(null);
    setError('');
    setShowAddBlock(false);
    setShowMenu(true);
  };
  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (!newBlockName.trim()) {
      return;
    }
    setAdding(true);
    setError('');
    try {
      // Image de fond (optionnelle)
      const imageUrl = newBlockImageFile
        ? await uploadImage(newBlockImageFile)
        : null;
      await api.post('/branches', {
        societe_id: Number(siteId),
        parent_branch_id: currentBranchId
          ? Number(currentBranchId)
          : null,
        nom: newBlockName.trim(),
        image_url: imageUrl,
      });
      setNewBlockName('');
      setNewBlockImageFile(null);
      setShowAddBlock(false);
      // Après création, afficher les enfants du node actuel.
      navigate(
        `/sites/${siteId}/blocks${
          splat ? '/' + splat : ''
        }`,
        {
          state: {
            siteName,
            nodeName,
          },
        }
      );
    } catch (err) {
      console.error(
        'Erreur ajout block :',
        err
      );
      setError(
        err.response?.data?.message ||
        "Erreur lors de l'ajout du block."
      );
    } finally {
      setAdding(false);
    }
  };
  // ============================================================
  // AJOUTER UN CONVOYEUR (nom + image, directement ici)
  // ============================================================
  const openAddConvoyeur = () => {
    setError('');
    setNewConvoyeurName('');
    setNewConvoyeurImageFile(null);
    setShowMenu(false);
    setShowAddConvoyeur(true);
  };
  const closeAddConvoyeur = () => {
    setNewConvoyeurName('');
    setNewConvoyeurImageFile(null);
    setError('');
    setShowAddConvoyeur(false);
    setShowMenu(true);
  };
  const handleAddConvoyeur = async (e) => {
    e.preventDefault();
    if (!newConvoyeurName.trim()) {
      return;
    }
    setAdding(true);
    setError('');
    try {
      // Image de fond (optionnelle)
      const imageUrl = newConvoyeurImageFile
        ? await uploadImage(newConvoyeurImageFile)
        : null;
      await api.post('/convoyeurs', {
        societe_id: Number(siteId),
        // null si le node actuel est le site lui-meme,
        // sinon ID du block / sous-block actuel.
        branch_id: currentBranchId
          ? Number(currentBranchId)
          : null,
        nom: newConvoyeurName.trim(),
        image_url: imageUrl,
      });
      setNewConvoyeurName('');
      setNewConvoyeurImageFile(null);
      setShowAddConvoyeur(false);
      // Après création, afficher les convoyeurs du node actuel.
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
    } catch (err) {
      console.error(
        'Erreur ajout convoyeur :',
        err
      );
      setError(
        err.response?.data?.message ||
        "Erreur lors de l'ajout du convoyeur."
      );
    } finally {
      setAdding(false);
    }
  };
  // ============================================================
  // AFFICHER LES BLOCKS
  // ============================================================
  const goToBlocksList = () => {
    navigate(
      `/sites/${siteId}/blocks${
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
  // ============================================================
  // AJOUTER UN CONVOYEUR
  // ============================================================
  const goToAddConvoyeur = () => {
    navigate(
      `/sites/${siteId}/convoyeurs${
        splat ? '/' + splat : ''
      }`,
      {
        state: {
          siteName,
          nodeName,
          openAddModal: true,
        },
      }
    );
  };
  // ============================================================
  // AFFICHER LES CONVOYEURS
  // ============================================================
  const goToConvoyeurs = () => {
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
  // ============================================================
  // RETOUR
  // ============================================================
  const goBack = () => {
    if (pathSegments.length === 0) {
      navigate('/dashboard');
    } else {
      navigate(
        `/sites/${siteId}/blocks${
          parentPath
            ? '/' + parentPath
            : ''
        }`,
        {
          state: {
            siteName,
          },
        }
      );
    }
  };
  // ============================================================
  // FERMER MENU
  // ============================================================
  const closeMenu = () => {
    setShowMenu(false);
    goBack();
  };
  // ============================================================
  // LOGOUT
  // ============================================================
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };
  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="nm-page">
      <div className="background-grid"></div>
      {/* ======================================================
          HEADER
      ====================================================== */}
      <header className="nm-header">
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
      {/* ======================================================
          CONTENU
      ====================================================== */}
      <div className="nm-content-aligner">
        <main className="nm-main">
          <button
            className="back-link"
            onClick={goBack}
          >
            ← Retour
          </button>
          <p className="nm-label">
            {siteName && pathSegments.length > 0
              ? siteName
              : 'SITE'}
          </p>
          <h1 className="nm-title">
            {nodeName || '...'}
          </h1>
        </main>
      </div>
      {/* ======================================================
          USER INFO
      ====================================================== */}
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
            <path
              d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5"
            />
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
      {/* ======================================================
          FOOTER
      ====================================================== */}
      <footer className="nm-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>
      {/* ======================================================
          MENU PRINCIPAL
      ====================================================== */}
      {showMenu && !showAddBlock && !showAddConvoyeur && (
        <div
          className="modal-overlay"
          onClick={closeMenu}
        >
          <div
            className="action-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="action-modal-header">
              <div>
                <span className="action-modal-label">
                  OPTIONS
                </span>
                <h2>
                  {nodeName || 'Site'}
                </h2>
              </div>
              <button
                className="modal-close"
                onClick={closeMenu}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>
            <div className="modal-divider"></div>
            {/* ==================================================
                CHARGEMENT
            ================================================== */}
            {nodeLoading && (
              <div className="loading-options">
                <div className="loading-spinner"></div>
                <span>
                  Chargement des options...
                </span>
              </div>
            )}
            {/* ==================================================
                ERREUR
            ================================================== */}
            {!nodeLoading && !nodeLoaded && (
              <div className="error-message">
                <span>!</span>
                {error ||
                  'Impossible de déterminer les enfants du node.'}
              </div>
            )}
            {/* ==================================================
                OPTIONS
                UNIQUEMENT APRES LE CHARGEMENT
            ================================================== */}
            {!nodeLoading && nodeLoaded && (
              <>
                {/* ==============================================
                    AJOUTER UN BLOCK
                    ADMIN UNIQUEMENT
                ============================================== */}
                {isAdmin && (
                  <button
                    className="action-option"
                    onClick={openAddBlock}
                  >
                    <div className="action-option-icon">
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 5v14" />
                        <path d="M5 12h14" />
                      </svg>
                    </div>
                    <div className="action-option-text">
                      <span>
                        Ajouter un block
                      </span>
                      <small>
                        Créer un nouveau block
                      </small>
                    </div>
                    <span className="action-option-arrow">
                      →
                    </span>
                  </button>
                )}
                {/* ==============================================
                    SI ENFANTS DIRECTS
                ============================================== */}
                {childrenCount > 0 && (
                  <button
                    className="action-option"
                    onClick={goToBlocksList}
                  >
                    <div className="action-option-icon">
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect
                          x="4"
                          y="4"
                          width="16"
                          height="16"
                          rx="2"
                        />
                        <path d="M9 4v16" />
                        <path d="M4 9h16" />
                      </svg>
                    </div>
                    <div className="action-option-text">
                      <span>
                        Afficher les blocks
                      </span>
                      <small>
                        Consulter les blocks existants
                      </small>
                    </div>
                    <span className="action-option-arrow">
                      →
                    </span>
                  </button>
                )}
                {/* ==============================================
                    SI AUCUN ENFANT
                ============================================== */}
                {childrenCount === 0 && (
                  <>
                    {/* ==========================================
                        AJOUTER UN CONVOYEUR
                        ADMIN UNIQUEMENT
                    ========================================== */}
                    {isAdmin && (
                      <button
                        className="action-option"
                        onClick={openAddConvoyeur}
                      >
                        <div className="action-option-icon">
                          <svg
                            viewBox="0 0 24 24"
                            width="21"
                            height="21"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 8h18" />
                            <path d="M3 16h18" />
                            <path d="M6 5v14" />
                            <path d="M18 5v14" />
                            <circle
                              cx="9"
                              cy="8"
                              r="1"
                            />
                            <circle
                              cx="15"
                              cy="16"
                              r="1"
                            />
                          </svg>
                        </div>
                        <div className="action-option-text">
                          <span>
                            Ajouter un convoyeur
                          </span>
                          <small>
                            Créer un nouveau convoyeur
                          </small>
                        </div>
                        <span className="action-option-arrow">
                          →
                        </span>
                      </button>
                    )}
                    {/* ==========================================
                        AFFICHER LES CONVOYEURS
                        ADMIN + TECHNICIEN
                    ========================================== */}
                    <button
                      className="action-option"
                      onClick={goToConvoyeurs}
                    >
                      <div className="action-option-icon">
                        <svg
                          viewBox="0 0 24 24"
                          width="21"
                          height="21"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="3"
                            y="6"
                            width="18"
                            height="12"
                            rx="2"
                          />
                          <path d="M7 6v12" />
                          <path d="M17 6v12" />
                        </svg>
                      </div>
                      <div className="action-option-text">
                        <span>
                          Afficher les convoyeurs
                        </span>
                        <small>
                          Consulter les convoyeurs existants
                        </small>
                      </div>
                      <span className="action-option-arrow">
                        →
                      </span>
                    </button>
                  </>
                )}
              </>
            )}
            {/* ==================================================
                ANNULER
            ================================================== */}
            <button
              className="action-cancel"
              onClick={closeMenu}
            >
              Annuler
            </button>
          </div>
        </div>
      )}
      {/* ======================================================
          MODAL AJOUTER UN BLOCK
      ====================================================== */}
      {showAddBlock && isAdmin && (
        <div
          className="modal-overlay"
          onClick={closeAddBlock}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="add-modal-header">
              <div>
                <span className="action-modal-label">
                  NOUVEAU BLOCK
                </span>
                <h2>
                  Ajouter un block
                </h2>
              </div>
              <button
                className="modal-close"
                onClick={closeAddBlock}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>
            <p className="modal-context">
              {nodeName
                ? `Sous : ${nodeName}`
                : 'Nouveau block'}
            </p>
            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}
            <form onSubmit={handleAddBlock}>
              <input
                type="text"
                value={newBlockName}
                onChange={(e) =>
                  setNewBlockName(e.target.value)
                }
                placeholder="Nom du block (ex: PORT)"
                autoFocus
                autoComplete="off"
              />
              {/* IMAGE DE FOND DE LA CARTE */}
              <ImageUploadField
                file={newBlockImageFile}
                currentUrl=""
                onChange={setNewBlockImageFile}
                onRemove={() => setNewBlockImageFile(null)}
                onError={setError}
                disabled={adding}
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel"
                  onClick={closeAddBlock}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="modal-confirm"
                  disabled={adding}
                >
                  {adding
                    ? 'Ajout...'
                    : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ======================================================
          MODAL AJOUTER UN CONVOYEUR
      ====================================================== */}
      {showAddConvoyeur && isAdmin && (
        <div
          className="modal-overlay"
          onClick={closeAddConvoyeur}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="add-modal-header">
              <div>
                <span className="action-modal-label">
                  NOUVEAU CONVOYEUR
                </span>
                <h2>
                  Ajouter un convoyeur
                </h2>
              </div>
              <button
                className="modal-close"
                onClick={closeAddConvoyeur}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>
            <p className="modal-context">
              {nodeName
                ? `Sous : ${nodeName}`
                : 'Nouveau convoyeur'}
            </p>
            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}
            <form onSubmit={handleAddConvoyeur}>
              <input
                type="text"
                value={newConvoyeurName}
                onChange={(e) =>
                  setNewConvoyeurName(e.target.value)
                }
                placeholder="Nom du convoyeur (ex: D31)"
                autoFocus
                autoComplete="off"
              />
              {/* IMAGE DE FOND DE LA CARTE */}
              <ImageUploadField
                file={newConvoyeurImageFile}
                currentUrl=""
                onChange={setNewConvoyeurImageFile}
                onRemove={() => setNewConvoyeurImageFile(null)}
                onError={setError}
                disabled={adding}
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel"
                  onClick={closeAddConvoyeur}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="modal-confirm"
                  disabled={adding}
                >
                  {adding
                    ? 'Ajout...'
                    : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ======================================================
          STYLE
      ====================================================== */}
      <style>{`
        * {
          box-sizing: border-box;
        }
        .nm-page {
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
        .nm-header {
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
        .nm-content-aligner {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
        }
        .nm-main {
          position: relative;
          z-index: 1;
          padding:
            40px 24px 100px 24px;
        }
        .back-link {
          background: none;
          border: none;
          color: #85878b;
          font-size: 12px;
          cursor: pointer;
          margin-bottom: 24px;
          padding:
            0 0 0 44px;
          transition:
            color 0.2s ease;
        }
        .back-link:hover {
          color: #F26F21;
        }
        .nm-label {
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 3px;
          margin:
            0 0 8px;
          padding-left: 44px;
          text-transform: uppercase;
        }
        .nm-title {
          color: #f4f4f4;
          font-size: 28px;
          font-weight: 800;
          margin:
            0 0 40px;
          letter-spacing: -0.5px;
          padding-left: 44px;
        }
        .user-info-block-reference {
          position: fixed;
          left: 24px;
          bottom: 24px;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 10px;
          padding:
            10px 16px 10px 10px;
          background:
            rgba(23,25,29,0.9);
          border:
            1px solid rgba(255,255,255,0.08);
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
        .nm-footer {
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
          z-index: 20;
          background:
            rgba(0,0,0,0.72);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          backdrop-filter: blur(5px);
          animation:
            modalFadeIn 0.2s ease;
        }
        @keyframes modalFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .action-modal {
          width: 100%;
          max-width: 470px;
          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.99),
              rgba(13,15,18,0.99)
            );
          border:
            1px solid rgba(255,255,255,0.09);
          border-radius: 14px;
          padding: 24px;
          box-shadow:
            0 30px 90px rgba(0,0,0,0.65);
          animation:
            modalScaleIn 0.22s ease;
        }
        @keyframes modalScaleIn {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .action-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
        }
        .action-modal-label {
          display: block;
          color: #F26F21;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2.5px;
          margin-bottom: 7px;
        }
        .action-modal-header h2,
        .add-modal-header h2 {
          margin: 0;
          color: #f4f4f4;
          font-size: 20px;
          font-weight: 750;
          letter-spacing: -0.2px;
        }
        .modal-close {
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border:
            1px solid rgba(255,255,255,0.08);
          border-radius: 7px;
          background:
            rgba(255,255,255,0.025);
          color: #85878b;
          font-size: 23px;
          font-weight: 300;
          line-height: 1;
          cursor: pointer;
          transition:
            all 0.2s ease;
        }
        .modal-close:hover {
          color: #F26F21;
          border-color:
            rgba(242,111,33,0.35);
          background:
            rgba(242,111,33,0.06);
        }
        .modal-divider {
          height: 1px;
          margin:
            20px 0 12px;
          background:
            rgba(255,255,255,0.07);
        }
        .action-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 15px 14px;
          margin-bottom: 8px;
          border:
            1px solid rgba(255,255,255,0.06);
          border-radius: 9px;
          background:
            rgba(255,255,255,0.025);
          color: #f4f4f4;
          text-align: left;
          cursor: pointer;
          transition:
            all 0.2s ease;
        }
        .action-option:hover {
          transform: translateY(-1px);
          border-color:
            rgba(242,111,33,0.38);
          background:
            rgba(242,111,33,0.055);
          box-shadow:
            0 7px 20px rgba(0,0,0,0.18);
        }
        .action-option-icon {
          width: 40px;
          height: 40px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border:
            1px solid rgba(242,111,33,0.25);
          background:
            rgba(242,111,33,0.06);
          border-radius: 8px;
        }
        .action-option-text {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .action-option-text span {
          color: #f2f2f2;
          font-size: 13px;
          font-weight: 700;
        }
        .action-option-text small {
          color: #666970;
          font-size: 10px;
        }
        .action-option-arrow {
          margin-left: auto;
          color: #45484d;
          font-size: 18px;
          transition:
            all 0.2s ease;
        }
        .action-option:hover .action-option-arrow {
          color: #F26F21;
          transform:
            translateX(3px);
        }
        .action-cancel {
          width: 100%;
          margin-top: 7px;
          padding: 11px;
          border:
            1px solid rgba(255,255,255,0.08);
          border-radius: 7px;
          background: transparent;
          color: #85878b;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition:
            all 0.2s ease;
        }
        .action-cancel:hover {
          color: #f1f1f1;
          border-color:
            rgba(255,255,255,0.15);
          background:
            rgba(255,255,255,0.025);
        }
        .loading-options {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 25px 10px;
          color: #777b82;
          font-size: 11px;
        }
        .loading-spinner {
          width: 16px;
          height: 16px;
          border:
            2px solid rgba(255,255,255,0.1);
          border-top-color: #F26F21;
          border-radius: 50%;
          animation:
            spin 0.8s linear infinite;
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        .modal-box {
          width: 100%;
          max-width: 400px;
          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.99),
              rgba(14,16,19,0.99)
            );
          border:
            1px solid rgba(255,255,255,0.08);
          border-radius: 14px;
          padding: 26px;
          box-shadow:
            0 30px 90px rgba(0,0,0,0.65);
          animation:
            modalScaleIn 0.22s ease;
        }
        .add-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
        }
        .modal-context {
          margin:
            16px 0 18px;
          color: #85878b;
          font-size: 11px;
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
            10px 20px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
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
          border: none;
        }
        .modal-confirm:hover:not(:disabled) {
          background: #ff7b2e;
        }
        .modal-confirm:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 18px;
          padding:
            10px 12px;
          border:
            1px solid rgba(220,70,70,0.25);
          background:
            rgba(220,70,70,0.06);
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
          background:
            rgba(220,70,70,0.2);
          font-weight: 700;
        }
        @media (max-width: 700px) {
          .nm-header {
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
          .nm-main {
            padding:
              32px 20px 120px;
          }
          .back-link,
          .nm-label,
          .nm-title {
            padding-left: 0;
          }
          .nm-title {
            font-size: 22px;
          }
          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
            padding:
              8px 14px 8px 8px;
          }
          .action-modal,
          .modal-box {
            max-width: 100%;
          }
          .action-modal {
            padding: 20px;
          }
          .action-option {
            padding: 13px 12px;
          }
        }
      `}</style>
    </div>
  );
}
export default NodeMenu;