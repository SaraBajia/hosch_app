import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';
import ImageUploadField from '../components/ImageUploadField';
import { uploadImage, getImageUrl } from '../utils/imageUpload';
// Images des blocks
import portImage from '../assets/blocks/port.jpeg';
import jphImage from '../assets/blocks/jph.jpeg';
import soufrImage from '../assets/blocks/soufr.jpeg';
import downstreamImage from '../assets/blocks/downstream.jpeg';
import laverieImage from '../assets/blocks/laverie.jpeg';
import parcLwafiImage from '../assets/blocks/parc_lwafi.jpeg';
import sidiChnanImage from '../assets/blocks/sidi_chnan.jpeg';
// Explorer affiche la liste des blocks d'un noeud (site ou branche),
// a n'importe quelle profondeur. Cliquer sur un block ouvre le NodeMenu.
function Explorer() {
  const navigate = useNavigate();
  const { siteId, '*': splat } = useParams();
  const location = useLocation();
  const pathSegments = splat
    ? splat.split('/').filter(Boolean)
    : [];
  const currentParentId =
    pathSegments.length > 0
      ? pathSegments[pathSegments.length - 1]
      : null;
  const [siteName, setSiteName] = useState(
    location.state?.siteName || ''
  );
  const [nodeName, setNodeName] = useState(
    location.state?.nodeName || ''
  );
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newBlockName, setNewBlockName] = useState('');
  const [adding, setAdding] = useState(false);
  // Block en cours de modification
  // null = mode ajout
  const [editingBlock, setEditingBlock] = useState(null);
  // Image du block
  const [newBlockImageFile, setNewBlockImageFile] = useState(null);
  const [removeBlockImage, setRemoveBlockImage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Vider la recherche quand on change de niveau
  useEffect(() => {
    setSearchTerm('');
  }, [siteId, splat]);
  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );
  const isAdmin = user.role === 'admin';
  // ============================================================
  // IMAGES DES BLOCKS
  // ============================================================
  const getBlockImage = (blockName) => {
    const name = (blockName || '').trim().toLowerCase();
    const images = {
      port: portImage,
      jph: jphImage,
      soufr: soufrImage,
      downstream: downstreamImage,
      laverie: laverieImage,
      'parc lwafi': parcLwafiImage,
      'sidi chnan': sidiChnanImage,
    };
    return images[name] || null;
  };
  // ============================================================
  // CHARGEMENT DU NOM DU NODE
  // ============================================================
  const fetchNodeName = async () => {
    try {
      if (currentParentId) {
        const res = await api.get(
          `/branches/${currentParentId}`
        );
        setNodeName(res.data.nom);
      } else {
        const res = await api.get('/societes');
        const site = res.data.find(
          (s) => String(s.id) === String(siteId)
        );
        if (site) {
          setNodeName(site.nom);
          setSiteName(site.nom);
        }
      }
    } catch (err) {
      // Erreur silencieuse
    }
  };
  // ============================================================
  // CHARGEMENT DES BLOCKS
  // ============================================================
  const fetchBlocks = async () => {
    setLoading(true);
    setError('');
    try {
      const parentParam = currentParentId
        ? currentParentId
        : 'null';
      const res = await api.get(
        `/branches?societe_id=${siteId}&parent_branch_id=${parentParam}`
      );
      setBlocks(res.data);
    } catch (err) {
      setError('Impossible de charger les blocks.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchBlocks();
    if (!nodeName) {
      fetchNodeName();
    }
  }, [currentParentId, siteId]);
  // ============================================================
  // OUVRIR MODAL AJOUT
  // ============================================================
  const openAddModal = () => {
    setEditingBlock(null);
    setNewBlockName('');
    setNewBlockImageFile(null);
    setRemoveBlockImage(false);
    setError('');
    setShowModal(true);
  };
  // ============================================================
  // OUVRIR MODAL MODIFICATION
  // ============================================================
  const openEditModal = (block) => {
    if (!isAdmin) return;
    setEditingBlock(block);
    setNewBlockName(block.nom || '');
    setNewBlockImageFile(null);
    setRemoveBlockImage(false);
    setError('');
    setShowModal(true);
  };
  // ============================================================
  // FERMER MODAL
  // ============================================================
  const closeModal = () => {
    if (adding) return;
    setShowModal(false);
    setEditingBlock(null);
    setNewBlockName('');
    setNewBlockImageFile(null);
    setRemoveBlockImage(false);
    setError('');
  };
  // ============================================================
  // AJOUT / MODIFICATION BLOCK
  // ============================================================
  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (editingBlock && !isAdmin) return;
    if (!newBlockName.trim()) {
      setError('Veuillez saisir le nom du block.');
      return;
    }
    setAdding(true);
    setError('');
    try {
      // Image actuelle du block
      let imageUrl = editingBlock
        ? editingBlock.image_url || null
        : null;
      // Si l'utilisateur supprime l'image
      if (removeBlockImage) {
        imageUrl = null;
      }
      // Si l'utilisateur choisit une nouvelle image
      if (newBlockImageFile) {
        imageUrl = await uploadImage(
          newBlockImageFile
        );
      }
      // ======================================================
      // MODIFICATION
      // ======================================================
      if (editingBlock) {
        await api.put(
          `/branches/${editingBlock.id}`,
          {
            nom: newBlockName.trim(),
            image_url: imageUrl,
          }
        );
      }
      // ======================================================
      // AJOUT
      // ======================================================
      else {
        await api.post('/branches', {
          societe_id: Number(siteId),
          parent_branch_id: currentParentId
            ? Number(currentParentId)
            : null,
          nom: newBlockName.trim(),
          image_url: imageUrl,
        });
      }
      // Réinitialisation
      setNewBlockName('');
      setNewBlockImageFile(null);
      setRemoveBlockImage(false);
      setEditingBlock(null);
      setShowModal(false);
      // Recharger les blocks
      await fetchBlocks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Erreur lors de l'enregistrement du block."
      );
    } finally {
      setAdding(false);
    }
  };
  // ============================================================
  // SUPPRESSION
  // ============================================================
  const handleDeleteBlock = async (block) => {
    if (!isAdmin) return;
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le block "${block.nom}" ?`
    );
    if (!confirmed) return;
    try {
      await api.delete(
        `/branches/${block.id}`
      );
      setBlocks((prev) =>
        prev.filter(
          (item) => item.id !== block.id
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Erreur lors de la suppression du block.'
      );
    }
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
  // OUVRIR NODE MENU
  // ============================================================
  const goToBlockMenu = (block) => {
    const newPath =
      pathSegments.length > 0
        ? `${splat}/${block.id}`
        : `${block.id}`;
    navigate(
      `/sites/${siteId}/node/${newPath}`,
      {
        state: {
          siteName,
          nodeName: block.nom,
        },
      }
    );
  };
  // ============================================================
  // RETOUR
  // ============================================================
  const goBackToMenu = () => {
    if (pathSegments.length === 0) {
      navigate('/dashboard');
      return;
    }
    const parentPath = pathSegments
      .slice(0, -1)
      .join('/');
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

  const filteredBlocks = normalizedSearch
    ? blocks.filter((item) =>
        normalizeText(item.nom).includes(normalizedSearch)
      )
    : blocks;

  return (
    <div className="ex-page">
      <div className="background-grid"></div>
      {/* ======================================================
          HEADER
      ====================================================== */}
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
      {/* ======================================================
          MAIN
      ====================================================== */}
      <div className="ex-content-aligner">
        <main className="ex-main">
          <button
            className="back-link"
            onClick={goBackToMenu}
          >
            ← Retour à {nodeName || 'ce niveau'}
          </button>
          <div className="ex-top">
            <div>
              <p className="ex-label">
                {siteName || 'SITE'}
              </p>
              <h1 className="ex-title">
                Blocks de {nodeName || '...'}
              </h1>
            </div>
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
                Ajouter un block
              </button>
            )}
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
              placeholder="Rechercher un block..."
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
            <div className="ex-grid">
              {/* ==================================================
                  BLOCKS
              ================================================== */}
              {filteredBlocks.map((block) => {
                // Image uploadée par l'utilisateur
                // prioritaire sur l'image locale
                const blockImage = block.image_url
                  ? getImageUrl(block.image_url)
                  : getBlockImage(block.nom);
                return (
                  <div
                    key={block.id}
                    className="block-card"
                  >
                    {/* ==================================================
                        IMAGE
                    ================================================== */}
                    {blockImage && (
                      <div className="block-image-container">
                        <img
                          src={blockImage}
                          alt={block.nom}
                          className="block-image"
                        />
                        <div className="block-image-overlay"></div>
                      </div>
                    )}
                    {/* ==================================================
                        CONTENU DU BLOCK
                    ================================================== */}
                    <div
                      className="block-card-content"
                      onClick={() =>
                        goToBlockMenu(block)
                      }
                    >
                      <div className="block-card-inner">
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
                              x="4"
                              y="4"
                              width="16"
                              height="16"
                              rx="2"
                            />
                            <path d="M9 4v16M4 9h16" />
                          </svg>
                        </div>
                        <h3>
                          {block.nom}
                        </h3>
                        <span className="block-arrow">
                          →
                        </span>
                      </div>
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
                            openEditModal(block);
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
                            handleDeleteBlock(block);
                          }}
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {/* ==================================================
                  EMPTY
              ================================================== */}
              {blocks.length > 0 &&
                filteredBlocks.length === 0 && (
                  <p className="empty-text">
                    Aucun résultat pour « {searchTerm} ».
                  </p>
                )}

              {blocks.length === 0 && !loading && (
                <p className="empty-text">
                  Aucun block disponible pour ce niveau.
                  {isAdmin
                    ? ' Cliquez sur "Ajouter un block" pour en créer un.'
                    : ''}
                </p>
              )}
            </div>
          )}
        </main>
      </div>
      {/* ======================================================
          FOOTER
      ====================================================== */}
      <footer className="ex-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>
      {/* ======================================================
          MODAL
      ====================================================== */}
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
              {editingBlock
                ? 'Modifier le block'
                : 'Ajouter un nouveau block'}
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
            <form onSubmit={handleAddBlock}>
              <input
                type="text"
                value={newBlockName}
                onChange={(e) =>
                  setNewBlockName(
                    e.target.value
                  )
                }
                placeholder="Nom du block"
                autoFocus
                autoComplete="off"
              />
              {/* ==================================================
                  IMAGE DU BLOCK
              ================================================== */}
              <ImageUploadField
                file={newBlockImageFile}
                currentUrl={
                  removeBlockImage
                    ? ''
                    : editingBlock?.image_url
                      ? getImageUrl(
                          editingBlock.image_url
                        )
                      : ''
                }
                onChange={(file) => {
                  setNewBlockImageFile(file);
                  setRemoveBlockImage(false);
                }}
                onRemove={() => {
                  setNewBlockImageFile(null);
                  setRemoveBlockImage(true);
                }}
                onError={(message) =>
                  setError(message)
                }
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
                    ? editingBlock
                      ? 'Enregistrement...'
                      : 'Ajout...'
                    : editingBlock
                      ? 'Enregistrer'
                      : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ======================================================
          STYLES
      ====================================================== */}
      <style>{`
        * {
          box-sizing: border-box;
        }
        .ex-page {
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
        /* ======================================================
           GRID
        ====================================================== */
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
        /* ======================================================
           HEADER
        ====================================================== */
        .ex-header {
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
          transition: all 0.2s ease;
        }
        .logout-button:hover {
          color: #e88989;
          border-color:
            rgba(220,70,70,0.3);
          background:
            rgba(220,70,70,0.06);
        }
        /* ======================================================
           MAIN
        ====================================================== */
        .ex-content-aligner {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
        }
        .ex-main {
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
        /* ======================================================
           ERROR
        ====================================================== */
        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 20px;
          margin-left: 44px;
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
        .loading-text,
        .empty-text {
          color: #5e6166;
          font-size: 13px;
          padding-left: 44px;
        }
        /* ======================================================
           GRID BLOCKS
        ====================================================== */
        .ex-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: 20px;
          padding-left: 44px;
        }
        /* ======================================================
           BLOCK CARD
        ====================================================== */
        .block-card {
          position: relative;
          flex:
            0 1 260px;
          min-height: 220px;
          background:
            #111316;
          border:
            1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          overflow: hidden;
          transition:
            all 0.25s ease;
        }
        .block-card:hover {
          border-color:
            rgba(242,111,33,0.4);
          transform:
            translateY(-3px);
          box-shadow:
            0 12px 30px
            rgba(0,0,0,0.35);
        }
        /* ======================================================
           IMAGE
        ====================================================== */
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
          transform:
            scale(1.01);
          transition:
            transform 0.35s ease,
            opacity 0.35s ease;
        }
        .block-image-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              to bottom,
              rgba(7,9,11,0.22),
              rgba(7,9,11,0.48)
            );
          transition:
            background 0.35s ease;
        }
        .block-card:hover .block-image {
          transform:
            scale(1.04);
          opacity: 0.96;
        }
        .block-card:hover .block-image-overlay {
          background:
            linear-gradient(
              to bottom,
              rgba(7,9,11,0.16),
              rgba(7,9,11,0.40)
            );
        }
        /* ======================================================
           BLOCK CONTENT
        ====================================================== */
        .block-card-content {
          position: relative;
          z-index: 1;
          min-height: 160px;
          padding:
            28px 24px 20px;
          cursor: pointer;
        }
        .block-card-inner {
          position: relative;
          z-index: 2;
        }
        .block-icon {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border:
            1px solid rgba(242,111,33,0.28);
          background:
            rgba(10,11,13,0.65);
          border-radius: 8px;
          margin-bottom: 18px;
          backdrop-filter: blur(4px);
        }
        .block-card h3 {
          margin: 0;
          color: #f4f4f4;
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.5px;
          text-shadow:
            0 2px 8px
            rgba(0,0,0,0.6);
        }
        .block-arrow {
          position: absolute;
          top: 0;
          right: 0;
          color: #85878b;
          font-size: 16px;
          transition:
            all 0.2s ease;
        }
        .block-card:hover .block-arrow {
          color: #F26F21;
          transform:
            translateX(3px);
        }
        /* ======================================================
           ACTIONS
        ====================================================== */
        .card-actions {
          position: relative;
          z-index: 3;
          display: flex;
          gap: 8px;
          padding:
            0 24px 20px;
        }
        .card-action {
          flex: 1;
          height: 34px;
          border:
            1px solid rgba(255,255,255,0.09);
          border-radius: 6px;
          background:
            rgba(10,11,13,0.52);
          backdrop-filter: blur(5px);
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
            rgba(242,111,33,0.08);
        }
        .card-action.danger:hover {
          color: #e88989;
          border-color:
            rgba(220,70,70,0.3);
          background:
            rgba(220,70,70,0.08);
        }
        /* ======================================================
           USER
        ====================================================== */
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
        /* ======================================================
           FOOTER
        ====================================================== */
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
        /* ======================================================
           MODAL
        ====================================================== */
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
            0 0 6px;
          color: #f4f4f4;
          font-size: 16px;
          font-weight: 700;
        }
        .modal-context {
          margin:
            0 0 18px;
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
        /* ======================================================
           RESPONSIVE
        ====================================================== */
        @media (max-width: 700px) {
          .ex-header {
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
          .ex-main {
            padding:
              32px 20px 120px;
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
          .block-card {
            flex:
              1 1 100%;
          }
          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
            padding:
              8px 14px 8px 8px;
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
export default Explorer;