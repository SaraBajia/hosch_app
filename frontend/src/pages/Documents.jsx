import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.jpeg';
import api from '../api/axios';

const SERVER_URL = 'http://localhost:5000';

function Documents() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const user = JSON.parse(
    localStorage.getItem('user') ||
      '{"nom": "Sara El Baji", "role": "admin"}'
  );

  const isAdmin = user.role === 'admin';

  // ============================================================
  // URL DU FICHIER
  // ============================================================

  const getFileUrl = (url) => {
    if (!url) return '';

    if (
      url.startsWith('http://') ||
      url.startsWith('https://')
    ) {
      return url;
    }

    return `${SERVER_URL}${url}`;
  };

  // ============================================================
  // RÉCUPÉRER LES DOCUMENTS
  // ============================================================

  const fetchDocuments = async () => {
    try {
      setLoadingDocuments(true);
      setError('');

      const response = await api.get('/documents');

      setDocuments(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      console.error(
        'Erreur récupération documents :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Impossible de charger les documents.'
      );
    } finally {
      setLoadingDocuments(false);
    }
  };

  // ============================================================
  // CHARGEMENT INITIAL
  // ============================================================

  useEffect(() => {
    fetchDocuments();
  }, []);

  // ============================================================
  // DISPARITION AUTOMATIQUE DES MESSAGES
  // ============================================================

  useEffect(() => {
    if (!message) {
      return;
    }

    const timer = setTimeout(() => {
      setMessage('');
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!error) {
      return;
    }

    const timer = setTimeout(() => {
      setError('');
    }, 4000);

    return () => clearTimeout(timer);
  }, [error]);

  // ============================================================
  // UPLOAD DIRECT
  // ============================================================

  const handleFiles = async (files) => {
    if (
      !isAdmin ||
      uploading
    ) {
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    const incomingFiles = Array.from(files);

    const validFiles = incomingFiles.filter((file) =>
      allowedTypes.includes(file.type)
    );

    const invalidCount =
      incomingFiles.length -
      validFiles.length;

    if (invalidCount > 0) {
      setError(
        'Certains fichiers ont été ignorés. Formats autorisés : PDF, JPG, JPEG, PNG et WEBP.'
      );
    } else {
      setError('');
    }

    if (validFiles.length === 0) {
      return;
    }

    // ========================================================
    // ENVOI DIRECT AU SERVEUR
    // ========================================================

    try {
      setUploading(true);
      setMessage('');
      setError('');

      const formData = new FormData();

      validFiles.forEach((file) => {
        formData.append(
          'files',
          file
        );
      });

      const response = await api.post(
        '/documents',
        formData
      );

      const uploadedDocuments =
        response.data?.documents || [];

      // Ajouter immédiatement les nouveaux documents
      if (
        Array.isArray(uploadedDocuments) &&
        uploadedDocuments.length > 0
      ) {
        setDocuments((prev) => [
          ...uploadedDocuments,
          ...prev
        ]);
      } else {
        // Sécurité si le backend ne retourne pas
        // directement la liste des documents
        await fetchDocuments();
      }

      setMessage(
        response.data?.message ||
          'Documents ajoutés avec succès.'
      );
    } catch (err) {
      console.error(
        'Erreur upload documents :',
        err
      );

      setError(
        err.response?.data?.message ||
          "Erreur lors de l'envoi des documents."
      );
    } finally {
      setUploading(false);
    }
  };

  // ============================================================
  // INPUT FILE
  // ============================================================

  const handleInputChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = '';
  };

  // ============================================================
  // DRAG & DROP
  // ============================================================

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);

    if (
      !isAdmin ||
      uploading
    ) {
      return;
    }

    handleFiles(
      e.dataTransfer.files
    );
  };

  // ============================================================
  // RECHERCHE / FILTRE
  // ============================================================

  const normalizeText = (text) =>
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const normalizedSearch = normalizeText(searchTerm);

  const filteredDocuments = normalizedSearch
    ? documents.filter((document) =>
        normalizeText(document.nom).includes(normalizedSearch)
      )
    : documents;

  const clearSearch = () => {
    setSearchTerm('');
  };

  // ============================================================
  // TAILLE
  // ============================================================

  const formatSize = (bytes) => {
    if (!bytes) {
      return '0 Ko';
    }

    const mb =
      bytes /
      (1024 * 1024);

    if (mb >= 1) {
      return `${mb.toFixed(1)} Mo`;
    }

    return `${Math.round(
      bytes / 1024
    )} Ko`;
  };

  // ============================================================
  // TYPE DOCUMENT
  // ============================================================

  const getDocumentType = (document) => {
    if (
      document.type ===
      'application/pdf'
    ) {
      return 'PDF';
    }

    return 'Image';
  };

  // ============================================================
  // SUPPRIMER UN DOCUMENT
  // ============================================================

  const handleDeleteDocument = async (
    documentId
  ) => {
    if (
      deletingId ||
      !isAdmin
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        'Voulez-vous vraiment supprimer ce document ?'
      );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(
        documentId
      );

      setMessage('');
      setError('');

      await api.delete(
        `/documents/${documentId}`
      );

      setDocuments((prev) =>
        prev.filter(
          (document) =>
            document.id !==
            documentId
        )
      );

      setMessage(
        'Document supprimé avec succès.'
      );
    } catch (err) {
      console.error(
        'Erreur suppression document :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors de la suppression du document.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // OUVRIR DOCUMENT
  // ============================================================

  const openDocument = (document) => {
    const url =
      getFileUrl(
        document.fichier_url
      );

    if (!url) {
      return;
    }

    window.open(
      url,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="documents-page">

      <div className="background-grid"></div>

      {/* ==================================================
          HEADER
      ================================================== */}

      <header className="documents-header">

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
            onClick={() => {
              localStorage.removeItem(
                'token'
              );

              localStorage.removeItem(
                'user'
              );

              navigate('/login');
            }}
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

      <main className="documents-main">

        <div className="documents-top">

          <div>

            <button
              className="back-button"
              onClick={() =>
                navigate('/dashboard')
              }
            >
              ← Retour aux sites
            </button>

            <p className="documents-label">
              BIBLIOTHÈQUE
            </p>

            <h1 className="documents-title">
              Documents
            </h1>

            <p className="documents-description">
              Centralisez les fichiers et images nécessaires
              à la gestion de l'installation.
            </p>

          </div>

        </div>

        {/* ==================================================
            MESSAGES
        ================================================== */}

        {message && (
          <div className="status-message success-message">

            <span className="status-icon">
              ✓
            </span>

            {message}

          </div>
        )}

        {error && (
          <div className="status-message error-message">

            <span className="status-icon">
              !
            </span>

            {error}

          </div>
        )}

        {/* ==================================================
            UPLOAD AREA
        ================================================== */}

        {isAdmin && (
          <div
            className={`upload-zone ${
              dragActive
                ? 'upload-zone-active'
                : ''
            } ${
              uploading
                ? 'upload-zone-disabled'
                : ''
            }`}
            onDragOver={(e) => {
              e.preventDefault();

              if (!uploading) {
                setDragActive(true);
              }
            }}
            onDragLeave={() => {
              setDragActive(false);
            }}
            onDrop={handleDrop}
            onClick={() => {
              if (!uploading) {
                fileInputRef.current?.click();
              }
            }}
          >

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              onChange={handleInputChange}
              style={{
                display: 'none'
              }}
              disabled={uploading}
            />

            <div className="upload-icon">

              {uploading ? (
                <div className="loading-spinner"></div>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="28"
                  height="28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4" />
                  <path d="M8 8l4-4 4 4" />
                  <path d="M5 20h14" />
                </svg>
              )}

            </div>

            <div className="upload-title">

              {uploading
                ? 'Envoi en cours...'
                : 'Ajouter des fichiers'}

            </div>

            <div className="upload-subtitle">

              {uploading
                ? 'Veuillez patienter'
                : 'Cliquez ici ou glissez-déposez vos fichiers'}

            </div>

            <div className="upload-formats">
              PDF • JPG • PNG • WEBP
            </div>

          </div>
        )}

        {/* ==================================================
            DOCUMENTS EXISTANTS
        ================================================== */}

        <section className="documents-section">

          <div className="section-heading">

            <span>
              DOCUMENTS
            </span>

            <span className="documents-count">

              {loadingDocuments
                ? 'Chargement...'
                : normalizedSearch
                  ? `${filteredDocuments.length} / ${documents.length} document${
                      documents.length > 1
                        ? 's'
                        : ''
                    }`
                  : `${documents.length} document${
                      documents.length > 1
                        ? 's'
                        : ''
                    }`}

            </span>

          </div>

          {/* ==================================================
              RECHERCHE
          ================================================== */}

          <div className="search-bar">

            <svg
              className="search-icon"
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
              className="search-input"
              placeholder="Rechercher un fichier ou une image..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  clearSearch();
                }
              }}
              autoComplete="off"
              spellCheck={false}
            />

            {searchTerm && (
              <button
                type="button"
                className="search-clear-button"
                onClick={clearSearch}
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

          {loadingDocuments ? (

            <div className="empty-documents">

              <div className="loading-spinner large-spinner"></div>

              <div>
                Chargement des documents...
              </div>

            </div>

          ) : documents.length === 0 ? (

            <div className="empty-documents">

              <div className="empty-documents-icon">

                <svg
                  viewBox="0 0 24 24"
                  width="30"
                  height="30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>

              </div>

              <div>
                Aucun document enregistré pour le moment.
              </div>

            </div>

          ) : filteredDocuments.length === 0 ? (

            <div className="empty-documents">

              <div className="empty-documents-icon">

                <svg
                  viewBox="0 0 24 24"
                  width="30"
                  height="30"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.3-4.3" />
                </svg>

              </div>

              <div>
                Aucun résultat pour « {searchTerm} ».
              </div>

            </div>

          ) : (

            <div className="files-list existing-files-list">

              {filteredDocuments.map(
                (document) => (

                  <div
                    className="file-card existing-file-card"
                    key={document.id}
                  >

                    <div
                      className="file-icon clickable-file-icon"
                      onClick={() =>
                        openDocument(
                          document
                        )
                      }
                      title="Ouvrir"
                    >

                      {document.type ===
                      'application/pdf'
                        ? (

                          <svg
                            viewBox="0 0 24 24"
                            width="23"
                            height="23"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <path d="M8 13h2" />
                            <path d="M8 17h5" />
                          </svg>

                        ) : (

                          <svg
                            viewBox="0 0 24 24"
                            width="23"
                            height="23"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect
                              x="3"
                              y="3"
                              width="18"
                              height="18"
                              rx="2"
                            />

                            <circle
                              cx="8.5"
                              cy="8.5"
                              r="1.5"
                            />

                            <path d="M21 15l-5-5L5 21" />

                          </svg>

                        )}

                    </div>

                    <div
                      className="file-info document-clickable"
                      onClick={() =>
                        openDocument(
                          document
                        )
                      }
                      title="Ouvrir le document"
                    >

                      <div className="file-name">
                        {document.nom}
                      </div>

                      <div className="file-meta">

                        {getDocumentType(
                          document
                        )}

                        <span>
                          •
                        </span>

                        {formatSize(
                          document.taille
                        )}

                        <span>
                          •
                        </span>

                        {document.created_at
                          ? new Date(
                              document.created_at
                            ).toLocaleDateString(
                              'fr-FR'
                            )
                          : ''}

                      </div>

                    </div>

                    {isAdmin && (

                      <button
                        className="delete-document-button"
                        onClick={(e) => {
                          e.stopPropagation();

                          handleDeleteDocument(
                            document.id
                          );
                        }}
                        disabled={
                          deletingId ===
                          document.id
                        }
                        title="Supprimer"
                      >

                        {deletingId ===
                        document.id ? (

                          <div className="small-spinner"></div>

                        ) : (

                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14H6L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                            <path d="M9 6V4h6v2" />
                          </svg>

                        )}

                      </button>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </section>

      </main>

      {/* ==================================================
          USER INFO
      ================================================== */}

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

      {/* ==================================================
          FOOTER
      ================================================== */}

      <footer className="documents-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      {/* ==================================================
          CSS
      ================================================== */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        .documents-page {
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;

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
          position: fixed;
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
        }

        .documents-header {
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
          max-height: 60px;
          object-fit: contain;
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

        .documents-main {
          max-width: 1100px;
          margin: 0 auto;

          position: relative;
          z-index: 1;

          padding:
            44px 24px 120px;
        }

        .documents-top {
          margin-bottom: 32px;
        }

        .back-button {
          margin-bottom: 22px;

          padding: 0;

          border: none;
          background: transparent;

          color: #777a80;

          font-size: 11px;

          cursor: pointer;

          transition: color 0.2s ease;
        }

        .back-button:hover {
          color: #F26F21;
        }

        .documents-label {
          margin: 0 0 8px;

          color: #F26F21;

          font-size: 11px;
          font-weight: 700;
          letter-spacing: 3px;
        }

        .documents-title {
          margin: 0;

          color: #f4f4f4;

          font-size: 30px;
          font-weight: 800;
        }

        .documents-description {
          margin: 10px 0 0;

          color: #666a70;

          font-size: 12px;
        }

        /* ==================================================
           MESSAGES
        ================================================== */

        .status-message {
          display: flex;
          align-items: center;
          gap: 10px;

          min-height: 44px;

          margin-bottom: 16px;

          padding:
            10px 14px;

          border-radius: 8px;

          font-size: 11px;
          font-weight: 600;

          animation:
            message-appear 0.25s ease;
        }

        .success-message {
          color: #a9d7b2;

          border:
            1px solid rgba(82,160,99,0.25);

          background:
            rgba(82,160,99,0.07);
        }

        .error-message {
          color: #e8a4a4;

          border:
            1px solid rgba(220,70,70,0.25);

          background:
            rgba(220,70,70,0.07);
        }

        .status-icon {
          width: 23px;
          height: 23px;

          display: flex;
          align-items: center;
          justify-content: center;

          flex-shrink: 0;

          border-radius: 50%;

          border:
            1px solid currentColor;

          font-size: 11px;
          font-weight: 800;
        }

        @keyframes message-appear {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* ==================================================
           UPLOAD
        ================================================== */

        .upload-zone {
          min-height: 210px;

          border:
            1px dashed rgba(242,111,33,0.35);

          border-radius: 12px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          background:
            rgba(242,111,33,0.025);

          cursor: pointer;

          transition:
            all 0.25s ease;
        }

        .upload-zone:hover,
        .upload-zone-active {
          border-color:
            rgba(242,111,33,0.75);

          background:
            rgba(242,111,33,0.06);

          box-shadow:
            0 12px 40px
            rgba(242,111,33,0.06);
        }

        .upload-zone-disabled {
          opacity: 0.65;
          cursor: wait;
        }

        .upload-icon {
          width: 58px;
          height: 58px;

          display: flex;
          align-items: center;
          justify-content: center;

          color: #F26F21;

          border:
            1px solid rgba(242,111,33,0.28);

          border-radius: 10px;

          background:
            rgba(242,111,33,0.06);

          margin-bottom: 15px;
        }

        .upload-title {
          color: #e9e9e9;

          font-size: 14px;
          font-weight: 800;
        }

        .upload-subtitle {
          margin-top: 7px;

          color: #707379;

          font-size: 11px;
        }

        .upload-formats {
          margin-top: 12px;

          color: #F26F21;

          font-size: 9px;
          font-weight: 700;

          letter-spacing: 1.5px;
        }

        /* ==================================================
           LOADING
        ================================================== */

        .loading-spinner {
          width: 25px;
          height: 25px;

          border:
            2px solid rgba(242,111,33,0.2);

          border-top-color:
            #F26F21;

          border-radius: 50%;

          animation:
            documents-spin 0.8s linear infinite;
        }

        .large-spinner {
          width: 30px;
          height: 30px;

          margin-bottom: 4px;
        }

        .small-spinner {
          width: 14px;
          height: 14px;

          border:
            2px solid rgba(220,70,70,0.2);

          border-top-color:
            #e88989;

          border-radius: 50%;

          animation:
            documents-spin 0.8s linear infinite;
        }

        @keyframes documents-spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* ==================================================
           DOCUMENTS
        ================================================== */

        .documents-section {
          margin-top: 38px;
        }

        .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;

          padding-bottom: 12px;

          border-bottom:
            1px solid rgba(255,255,255,0.07);

          color: #85878b;

          font-size: 10px;
          font-weight: 800;

          letter-spacing: 2px;
        }

        .documents-count {
          color: #4f5257;
          letter-spacing: 0;
        }

        .files-list {
          display: flex;
          flex-direction: column;

          gap: 8px;

          margin-top: 12px;
        }

        .file-card {
          display: flex;
          align-items: center;

          gap: 14px;

          min-height: 68px;

          padding:
            10px 14px;

          border:
            1px solid rgba(255,255,255,0.07);

          border-radius: 8px;

          background:
            rgba(17,19,23,0.8);

          transition:
            all 0.2s ease;
        }

        .file-card:hover {
          border-color:
            rgba(242,111,33,0.25);
        }

        .file-icon {
          width: 42px;
          height: 42px;

          flex-shrink: 0;

          display: flex;
          align-items: center;
          justify-content: center;

          color: #F26F21;

          border-radius: 7px;

          background:
            rgba(242,111,33,0.07);
        }

        .clickable-file-icon,
        .document-clickable {
          cursor: pointer;
        }

        .clickable-file-icon:hover {
          background:
            rgba(242,111,33,0.14);
        }

        .file-info {
          min-width: 0;
          flex: 1;
        }

        .file-name {
          color: #dedede;

          font-size: 12px;
          font-weight: 700;

          overflow: hidden;

          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .file-meta {
          display: flex;

          gap: 7px;

          margin-top: 5px;

          color: #666a70;

          font-size: 10px;
        }

        /* ==================================================
           DELETE
        ================================================== */

        .delete-document-button {
          width: 34px;
          height: 34px;

          flex-shrink: 0;

          display: flex;
          align-items: center;
          justify-content: center;

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 7px;

          background: transparent;

          color: #777a80;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .delete-document-button:hover {
          color: #e88989;

          border-color:
            rgba(220,70,70,0.3);

          background:
            rgba(220,70,70,0.05);
        }

        .delete-document-button:disabled {
          opacity: 0.5;
          cursor: wait;
        }

        /* ==================================================
           SEARCH
        ================================================== */

        .search-bar {
          position: relative;

          display: flex;
          align-items: center;

          margin-top: 14px;
        }

        .search-icon {
          position: absolute;
          left: 14px;

          color: #6d7076;

          pointer-events: none;
        }

        .search-input {
          width: 100%;
          height: 44px;

          padding: 0 42px 0 40px;

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 8px;

          background:
            rgba(17,19,23,0.8);

          color: #e9e9e9;

          font-size: 12px;
          font-family: inherit;

          outline: none;

          transition:
            all 0.2s ease;
        }

        .search-input::placeholder {
          color: #55585d;
        }

        .search-input:focus {
          border-color:
            rgba(242,111,33,0.5);

          box-shadow:
            0 0 0 3px
            rgba(242,111,33,0.08);
        }

        .search-clear-button {
          position: absolute;
          right: 8px;

          width: 28px;
          height: 28px;

          display: flex;
          align-items: center;
          justify-content: center;

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 6px;

          background: transparent;

          color: #85878b;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .search-clear-button:hover {
          color: #e88989;

          border-color:
            rgba(220,70,70,0.3);

          background:
            rgba(220,70,70,0.06);
        }

        /* ==================================================
           EMPTY
        ================================================== */

        .empty-documents {
          min-height: 190px;

          margin-top: 12px;

          display: flex;
          flex-direction: column;

          align-items: center;
          justify-content: center;

          gap: 12px;

          border:
            1px solid rgba(255,255,255,0.06);

          border-radius: 9px;

          color: #55585d;

          font-size: 11px;
        }

        .empty-documents-icon {
          color: #45484d;
        }

        /* ==================================================
           USER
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
        }

        .user-role {
          color: #F26F21;

          font-size: 9px;
          font-weight: 700;

          letter-spacing: 0.8px;

          text-transform: uppercase;
        }

        /* ==================================================
           FOOTER
        ================================================== */

        .documents-footer {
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
           RESPONSIVE
        ================================================== */

        @media (max-width: 700px) {

          .documents-header {
            height: 82px;
            padding: 0 20px;
          }

          .hosch-logo {
            width: 100px;
          }

          .header-title {
            display: none;
          }

          .documents-main {
            padding:
              30px 20px 120px;
          }

          .documents-title {
            font-size: 24px;
          }

          .upload-zone {
            min-height: 190px;
          }

          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
          }

          .file-card {
            gap: 10px;

            padding:
              10px;
          }

          .file-name {
            max-width: 100%;
          }

        }

      `}</style>

    </div>
  );
}

export default Documents;