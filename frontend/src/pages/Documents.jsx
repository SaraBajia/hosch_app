import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.jpeg';
import api from '../api/axios';

const SERVER_URL = (
  api.defaults?.baseURL ||
  'https://hosh-backend.bonto.run/api'
).replace(/\/api\/?$/, '');

function Documents() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [folders, setFolders] = useState([]);

  const [currentFolderId, setCurrentFolderId] = useState(null);

  const [dragActive, setDragActive] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [folderToRename, setFolderToRename] = useState(null);
  const [renameFolderName, setRenameFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState(false);
  const [deletingFolderId, setDeletingFolderId] = useState(null);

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
  // RÉCUPÉRER LES DOSSIERS
  // ============================================================

  const fetchFolders = async () => {
    try {
      const response = await api.get('/documents/folders');

      setFolders(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      console.error(
        'Erreur récupération dossiers :',
        err
      );

      setFolders([]);
    }
  };

  // ============================================================
  // CHARGEMENT INITIAL
  // ============================================================

  useEffect(() => {
    fetchDocuments();
    fetchFolders();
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
  // DOSSIER ACTUEL
  // ============================================================

  const currentFolder = folders.find(
    (folder) =>
      Number(folder.id) === Number(currentFolderId)
  );

  // ============================================================
  // CHEMIN DU DOSSIER
  // ============================================================

  const getFolderPath = () => {
    const path = [];
    let folder = currentFolder;

    while (folder) {
      path.unshift(folder);

      folder = folders.find(
        (item) =>
          Number(item.id) === Number(folder.parent_id)
      );
    }

    return path;
  };

  const folderPath = getFolderPath();

  // ============================================================
  // OUVRIR UN DOSSIER
  // ============================================================

  const openFolder = (folderId) => {
    setCurrentFolderId(folderId);
    setSearchTerm('');
    setShowNewMenu(false);
  };

  // ============================================================
  // RETOUR À LA RACINE
  // ============================================================

  const goToRoot = () => {
    setCurrentFolderId(null);
    setSearchTerm('');
  };

  // ============================================================
  // RETOUR AU DOSSIER PARENT
  // ============================================================

  const goToParentFolder = () => {
    if (!currentFolder) {
      goToRoot();
      return;
    }

    const parentId = currentFolder.parent_id;

    if (
      parentId === null ||
      parentId === undefined
    ) {
      goToRoot();
    } else {
      setCurrentFolderId(parentId);
      setSearchTerm('');
    }
  };

  // ============================================================
  // CRÉER UN DOSSIER
  // ============================================================

  const openNewFolderDialog = () => {
    if (!isAdmin) {
      return;
    }

    setShowNewMenu(false);
    setNewFolderName('');
    setError('');
    setMessage('');
    setShowFolderDialog(true);
  };

  const closeNewFolderDialog = () => {
    if (creatingFolder) {
      return;
    }

    setShowFolderDialog(false);
    setNewFolderName('');
  };

  const handleCreateFolder = async () => {
    if (!isAdmin || creatingFolder) {
      return;
    }

    const folderName = newFolderName.trim();

    if (!folderName) {
      setError(
        'Le nom du dossier est obligatoire.'
      );
      return;
    }

    try {
      setCreatingFolder(true);
      setError('');
      setMessage('');

      const response = await api.post(
        '/documents/folders',
        {
          nom: folderName,
          parent_id: currentFolderId
        }
      );

      const newFolder = response.data?.folder;

      if (newFolder) {
        setFolders((prev) => [
          ...prev,
          newFolder
        ]);
      } else {
        await fetchFolders();
      }

      setShowFolderDialog(false);
      setNewFolderName('');

      setMessage(
        response.data?.message ||
          'Dossier créé avec succès.'
      );
    } catch (err) {
      console.error(
        'Erreur création dossier :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors de la création du dossier.'
      );
    } finally {
      setCreatingFolder(false);
    }
  };

  // ============================================================
  // RENOMMER UN DOSSIER
  // ============================================================

  const openRenameDialog = (folder) => {
    if (!isAdmin) {
      return;
    }

    setFolderToRename(folder);
    setRenameFolderName(folder.nom || '');
    setError('');
    setMessage('');
    setShowRenameDialog(true);
  };

  const closeRenameDialog = () => {
    if (renamingFolder) {
      return;
    }

    setShowRenameDialog(false);
    setFolderToRename(null);
    setRenameFolderName('');
  };

  const handleRenameFolder = async () => {
    if (!isAdmin || renamingFolder || !folderToRename) {
      return;
    }

    const newName = renameFolderName.trim();

    if (!newName) {
      setError(
        'Le nom du dossier est obligatoire.'
      );
      return;
    }

    if (newName === folderToRename.nom) {
      closeRenameDialog();
      return;
    }

    try {
      setRenamingFolder(true);
      setError('');
      setMessage('');

      const response = await api.put(
        `/documents/folders/${folderToRename.id}`,
        { nom: newName }
      );

      setFolders((prev) =>
        prev.map((folder) =>
          Number(folder.id) ===
          Number(folderToRename.id)
            ? { ...folder, nom: newName }
            : folder
        )
      );

      setShowRenameDialog(false);
      setFolderToRename(null);
      setRenameFolderName('');

      setMessage(
        response.data?.message ||
          'Dossier renommé avec succès.'
      );
    } catch (err) {
      console.error(
        'Erreur renommage dossier :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors du renommage du dossier.'
      );
    } finally {
      setRenamingFolder(false);
    }
  };

  // ============================================================
  // SUPPRIMER UN DOSSIER
  // ============================================================

  const handleDeleteFolder = async (folder) => {
    if (!isAdmin || deletingFolderId) {
      return;
    }

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le dossier « ${folder.nom} » ainsi que tout son contenu ?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingFolderId(folder.id);
      setMessage('');
      setError('');

      const response = await api.delete(
        `/documents/folders/${folder.id}`
      );

      await fetchFolders();
      await fetchDocuments();

      setMessage(
        response.data?.message ||
          'Dossier supprimé avec succès.'
      );
    } catch (err) {
      console.error(
        'Erreur suppression dossier :',
        err
      );

      setError(
        err.response?.data?.message ||
          'Erreur lors de la suppression du dossier.'
      );
    } finally {
      setDeletingFolderId(null);
    }
  };

  // ============================================================
  // UPLOAD
  // ============================================================

  const handleFiles = async (files) => {
    if (
      !isAdmin ||
      uploading ||
      currentFolderId === null
    ) {
      return;
    }

    const allowedExtensions = [
      '.pdf',
      '.jpg',
      '.jpeg',
      '.png',
      '.webp',
      '.doc',
      '.docx',
      '.xls',
      '.xlsx'
    ];

    const incomingFiles = Array.from(files);

    const validFiles = incomingFiles.filter((file) => {
      const name = file.name || '';

      const extension =
        name.includes('.')
          ? `.${name.split('.').pop().toLowerCase()}`
          : '';

      return allowedExtensions.includes(
        extension
      );
    });

    const invalidCount =
      incomingFiles.length -
      validFiles.length;

    if (invalidCount > 0) {
      setError(
        'Certains fichiers ont été ignorés. Formats autorisés : PDF, JPG, PNG, WEBP, Word et Excel.'
      );
    } else {
      setError('');
    }

    if (validFiles.length === 0) {
      return;
    }

    // ========================================================
    // ENVOI AU SERVEUR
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

      // Si un dossier est ouvert,
      // les fichiers seront ajoutés dans ce dossier.
      if (currentFolderId !== null) {
        formData.append(
          'folder_id',
          String(currentFolderId)
        );
      }

      const response = await api.post(
        '/documents',
        formData
      );

      const uploadedDocuments =
        response.data?.documents || [];

      if (
        Array.isArray(uploadedDocuments) &&
        uploadedDocuments.length > 0
      ) {
        setDocuments((prev) => [
          ...uploadedDocuments,
          ...prev
        ]);
      } else {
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
      uploading ||
      currentFolderId === null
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

  const normalizedSearch =
    normalizeText(searchTerm);

  // ============================================================
  // DOSSIERS DU DOSSIER ACTUEL
  // ============================================================

  const visibleFolders = folders.filter(
    (folder) => {
      const parentId =
        folder.parent_id === null ||
        folder.parent_id === undefined
          ? null
          : Number(folder.parent_id);

      const currentId =
        currentFolderId === null
          ? null
          : Number(currentFolderId);

      return parentId === currentId;
    }
  );

  const filteredFolders =
    normalizedSearch
      ? visibleFolders.filter((folder) =>
          normalizeText(
            folder.nom
          ).includes(
            normalizedSearch
          )
        )
      : visibleFolders;

  // ============================================================
  // DOCUMENTS DU DOSSIER ACTUEL
  // ============================================================

  const visibleDocuments =
    documents.filter((document) => {
      const documentFolderId =
        document.folder_id === null ||
        document.folder_id === undefined
          ? null
          : Number(document.folder_id);

      const currentId =
        currentFolderId === null
          ? null
          : Number(currentFolderId);

      return (
        documentFolderId ===
        currentId
      );
    });

  const filteredDocuments =
    normalizedSearch
      ? visibleDocuments.filter(
          (document) =>
            normalizeText(
              document.nom
            ).includes(
              normalizedSearch
            )
        )
      : visibleDocuments;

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
    const type =
      String(
        document.type || ''
      ).toLowerCase();

    const name =
      String(
        document.nom || ''
      ).toLowerCase();

    if (
      type ===
        'application/pdf' ||
      name.endsWith('.pdf')
    ) {
      return 'PDF';
    }

    if (
      type.includes('word') ||
      name.endsWith('.doc') ||
      name.endsWith('.docx')
    ) {
      return 'Word';
    }

    if (
      type.includes('excel') ||
      type.includes('spreadsheet') ||
      name.endsWith('.xls') ||
      name.endsWith('.xlsx')
    ) {
      return 'Excel';
    }

    if (
      type.startsWith('image/') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.png') ||
      name.endsWith('.webp')
    ) {
      return 'Image';
    }

    return 'Fichier';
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
            NOUVEAU
        ================================================== */}

        {isAdmin && currentFolderId === null && (
          <div className="new-menu-container">

            <button
              className="new-button"
              onClick={openNewFolderDialog}
            >
              <span className="new-button-icon">
                +
              </span>

              Nouveau
            </button>

          </div>
        )}

        {/* ==================================================
            UPLOAD AREA
        ================================================== */}

        {isAdmin && currentFolder && (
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
              accept="
                .pdf,
                .jpg,
                .jpeg,
                .png,
                .webp,
                .doc,
                .docx,
                .xls,
                .xlsx,
                application/pdf,
                image/jpeg,
                image/png,
                image/webp,
                application/msword,
                application/vnd.openxmlformats-officedocument.wordprocessingml.document,
                application/vnd.ms-excel,
                application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
              "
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
                : currentFolder
                  ? `Ajouter dans « ${currentFolder.nom} »`
                  : 'Cliquez ici ou glissez-déposez vos fichiers'}

            </div>

            <div className="upload-formats">
              PDF • JPG • PNG • WEBP • WORD • EXCEL
            </div>

          </div>
        )}

        {/* ==================================================
            DOCUMENTS EXISTANTS
        ================================================== */}

        <section className="documents-section">

          <div className="section-heading">

            <span>
              {currentFolder
                ? currentFolder.nom
                : 'DOCUMENTS'}
            </span>

            <span className="documents-count">

              {loadingDocuments
                ? 'Chargement...'
                : `${filteredFolders.length + filteredDocuments.length} élément${
                    filteredFolders.length +
                      filteredDocuments.length >
                    1
                      ? 's'
                      : ''
                  }`}

            </span>

          </div>

          {/* ==================================================
              BREADCRUMB
          ================================================== */}

          <div className="breadcrumb">

            <button
              className={`breadcrumb-item ${
                currentFolderId === null
                  ? 'breadcrumb-active'
                  : ''
              }`}
              onClick={goToRoot}
            >
              Documents
            </button>

            {folderPath.map(
              (folder, index) => (
                <div
                  className="breadcrumb-part"
                  key={folder.id}
                >

                  <span className="breadcrumb-separator">
                    /
                  </span>

                  <button
                    className={`breadcrumb-item ${
                      index ===
                      folderPath.length - 1
                        ? 'breadcrumb-active'
                        : ''
                    }`}
                    onClick={() =>
                      openFolder(
                        folder.id
                      )
                    }
                  >
                    {folder.nom}
                  </button>

                </div>
              )
            )}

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
              <circle
                cx="11"
                cy="11"
                r="7"
              />

              <path d="M21 21l-4.3-4.3" />

            </svg>

            <input
              type="text"
              className="search-input"
              placeholder="Rechercher un fichier ou un dossier..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (
                  e.key === 'Escape'
                ) {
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
                onClick={
                  clearSearch
                }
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
              BOUTON RETOUR
          ================================================== */}

          {currentFolder && (
            <button
              className="folder-back-button"
              onClick={
                goToParentFolder
              }
            >
              ← Retour au dossier précédent
            </button>
          )}

          {loadingDocuments ? (

            <div className="empty-documents">

              <div className="loading-spinner large-spinner"></div>

              <div>
                Chargement des documents...
              </div>

            </div>

          ) : (

            <>

              {/* ==================================================
                  DOSSIERS
              ================================================== */}

              {filteredFolders.length > 0 && (
                <div className="files-list folders-list">

                  {filteredFolders.map(
                    (folder) => (
                      <div
                        className="file-card folder-card"
                        key={folder.id}
                        onClick={() =>
                          openFolder(
                            folder.id
                          )
                        }
                      >

                        <div className="file-icon folder-icon">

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
                            <path d="M3 7a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                          </svg>

                        </div>

                        <div className="file-info">

                          <div className="file-name">
                            {folder.nom}
                          </div>

                          <div className="file-meta">
                            Dossier
                          </div>

                        </div>

                        <div className="folder-right">

                        <div className="folder-arrow">
                          →
                        </div>

                        {isAdmin && (
                          <div
                            className="folder-actions"
                            onClick={(e) =>
                              e.stopPropagation()
                            }
                          >

                            <button
                              className="edit-folder-button"
                              onClick={(e) => {
                                e.stopPropagation();

                                openRenameDialog(
                                  folder
                                );
                              }}
                              title="Renommer"
                            >

                              <svg
                                viewBox="0 0 24 24"
                                width="13"
                                height="13"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                              </svg>

                            </button>

                            <button
                              className="delete-document-button"
                              onClick={(e) => {
                                e.stopPropagation();

                                handleDeleteFolder(
                                  folder
                                );
                              }}
                              disabled={
                                deletingFolderId ===
                                folder.id
                              }
                              title="Supprimer"
                            >

                              {deletingFolderId ===
                              folder.id ? (

                                <div className="small-spinner"></div>

                              ) : (

                                <svg
                                  viewBox="0 0 24 24"
                                  width="13"
                                  height="13"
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

                          </div>
                        )}

                        </div>

                      </div>
                    )
                  )}

                </div>
              )}

              {/* ==================================================
                  DOCUMENTS
              ================================================== */}

              {filteredDocuments.length > 0 && (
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

                          {getDocumentType(
                            document
                          ) === 'PDF' ? (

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

                          ) : getDocumentType(
                              document
                            ) === 'Word' ? (

                            <div className="file-type-letter">
                              W
                            </div>

                          ) : getDocumentType(
                              document
                            ) === 'Excel' ? (

                            <div className="file-type-letter">
                              X
                            </div>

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

              {/* ==================================================
                  VIDE
              ================================================== */}

              {filteredFolders.length === 0 &&
                filteredDocuments.length === 0 && (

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
                      {normalizedSearch
                        ? `Aucun résultat pour « ${searchTerm} ».`
                        : currentFolder
                          ? 'Ce dossier est vide.'
                          : 'Aucun document ou dossier enregistré pour le moment.'}
                    </div>

                  </div>

                )}

            </>

          )}

        </section>

      </main>

      {/* ==================================================
          DIALOGUE NOUVEAU DOSSIER
      ================================================== */}

      {showFolderDialog && (
        <div
          className="folder-dialog-overlay"
          onClick={(e) => {
            if (
              e.target ===
              e.currentTarget
            ) {
              closeNewFolderDialog();
            }
          }}
        >

          <div className="folder-dialog">

            <div className="folder-dialog-title">
              Nouveau dossier
            </div>

            <div className="folder-dialog-subtitle">
              {currentFolder
                ? `Créer un dossier dans « ${currentFolder.nom} »`
                : 'Créer un nouveau dossier dans Documents'}
            </div>

            <input
              type="text"
              className="folder-name-input"
              placeholder="Nom du dossier"
              value={newFolderName}
              onChange={(e) =>
                setNewFolderName(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter'
                ) {
                  handleCreateFolder();
                }

                if (
                  e.key === 'Escape'
                ) {
                  closeNewFolderDialog();
                }
              }}
              autoFocus
              maxLength={150}
              disabled={creatingFolder}
            />

            <div className="folder-dialog-actions">

              <button
                className="folder-cancel-button"
                onClick={
                  closeNewFolderDialog
                }
                disabled={creatingFolder}
              >
                Annuler
              </button>

              <button
                className="folder-create-button"
                onClick={
                  handleCreateFolder
                }
                disabled={
                  creatingFolder
                }
              >

                {creatingFolder
                  ? 'Création...'
                  : 'Créer'}

              </button>

            </div>

          </div>

        </div>
      )}

      {/* ==================================================
          DIALOGUE RENOMMER DOSSIER
      ================================================== */}

      {showRenameDialog && (
        <div
          className="folder-dialog-overlay"
          onClick={(e) => {
            if (
              e.target ===
              e.currentTarget
            ) {
              closeRenameDialog();
            }
          }}
        >

          <div className="folder-dialog">

            <div className="folder-dialog-title">
              Renommer le dossier
            </div>

            <div className="folder-dialog-subtitle">
              Modifier le nom du dossier
              {folderToRename
                ? ` « ${folderToRename.nom} »`
                : ''}
            </div>

            <input
              type="text"
              className="folder-name-input"
              placeholder="Nom du dossier"
              value={renameFolderName}
              onChange={(e) =>
                setRenameFolderName(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter'
                ) {
                  handleRenameFolder();
                }

                if (
                  e.key === 'Escape'
                ) {
                  closeRenameDialog();
                }
              }}
              autoFocus
              maxLength={150}
              disabled={renamingFolder}
            />

            <div className="folder-dialog-actions">

              <button
                className="folder-cancel-button"
                onClick={
                  closeRenameDialog
                }
                disabled={renamingFolder}
              >
                Annuler
              </button>

              <button
                className="folder-create-button"
                onClick={
                  handleRenameFolder
                }
                disabled={
                  renamingFolder
                }
              >

                {renamingFolder
                  ? 'Enregistrement...'
                  : 'Enregistrer'}

              </button>

            </div>

          </div>

        </div>
      )}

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
           NOUVEAU
        ================================================== */

        .new-menu-container {
          position: relative;
          display: inline-block;

          margin-bottom: 16px;
        }

        .new-button {
          height: 42px;

          display: flex;
          align-items: center;
          gap: 9px;

          padding:
            0 15px;

          border:
            1px solid rgba(242,111,33,0.35);

          border-radius: 8px;

          background:
            rgba(242,111,33,0.07);

          color: #F26F21;

          font-size: 11px;
          font-weight: 800;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .new-button:hover {
          border-color:
            rgba(242,111,33,0.7);

          background:
            rgba(242,111,33,0.12);
        }

        .new-button-icon {
          font-size: 18px;
          line-height: 1;
        }

        .new-button-arrow {
          margin-left: 2px;
          font-size: 11px;
        }

        .new-menu {
          position: absolute;

          top: calc(100% + 7px);
          left: 0;

          min-width: 190px;

          padding: 5px;

          z-index: 10;

          border:
            1px solid rgba(255,255,255,0.09);

          border-radius: 8px;

          background:
            rgba(20,22,26,0.98);

          box-shadow:
            0 14px 35px
            rgba(0,0,0,0.4);
        }

        .new-menu-item {
          width: 100%;

          display: flex;
          align-items: center;

          gap: 10px;

          padding:
            10px 11px;

          border: none;

          border-radius: 6px;

          background: transparent;

          color: #c9c9c9;

          font-family: inherit;
          font-size: 11px;

          text-align: left;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .new-menu-item:hover {
          color: #F26F21;

          background:
            rgba(242,111,33,0.08);
        }

        .new-menu-icon {
          display: flex;
          align-items: center;
          justify-content: center;

          color: #F26F21;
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

        /* ==================================================
           BREADCRUMB
        ================================================== */

        .breadcrumb {
          display: flex;
          align-items: center;
          flex-wrap: wrap;

          gap: 4px;

          margin-top: 12px;

          min-height: 30px;
        }

        .breadcrumb-part {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .breadcrumb-separator {
          color: #4f5257;
          font-size: 12px;
        }

        .breadcrumb-item {
          padding: 4px 6px;

          border: none;
          border-radius: 5px;

          background: transparent;

          color: #666a70;

          font-family: inherit;
          font-size: 10px;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .breadcrumb-item:hover {
          color: #F26F21;
          background:
            rgba(242,111,33,0.05);
        }

        .breadcrumb-active {
          color: #F26F21;
          font-weight: 700;
        }

        .folder-back-button {
          margin-top: 4px;

          padding: 5px 6px;

          border: none;

          background: transparent;

          color: #666a70;

          font-family: inherit;
          font-size: 10px;

          cursor: pointer;

          transition:
            color 0.2s ease;
        }

        .folder-back-button:hover {
          color: #F26F21;
        }

        .files-list {
          display: flex;
          flex-direction: column;

          gap: 8px;

          margin-top: 12px;
        }

        .folder-card {
          cursor: pointer;
        }

        .folder-card:hover {
          border-color:
            rgba(242,111,33,0.35);

          background:
            rgba(242,111,33,0.035);
        }

        .folder-icon {
          color: #F26F21;

          background:
            rgba(242,111,33,0.09);
        }

        .folder-arrow {
          color: #55585d;

          font-size: 15px;

          transition:
            color 0.2s ease;
        }

        .folder-card:hover .folder-arrow {
          color: #F26F21;
        }

        .folder-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          justify-content: center;

          gap: 5px;

          flex-shrink: 0;
        }

        .folder-actions {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: flex-end;

          gap: 4px;

          flex-shrink: 0;
        }

        .folder-actions .delete-document-button {
          width: 26px;
          height: 26px;

          border-radius: 6px;
        }

        .folder-actions .small-spinner {
          width: 11px;
          height: 11px;
        }

        .edit-folder-button {
          width: 26px;
          height: 26px;

          flex-shrink: 0;

          display: flex;
          align-items: center;
          justify-content: center;

          border:
            1px solid rgba(255,255,255,0.08);

          border-radius: 6px;

          background: transparent;

          color: #777a80;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .edit-folder-button:hover {
          color: #F26F21;

          border-color:
            rgba(242,111,33,0.35);

          background:
            rgba(242,111,33,0.06);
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

        .file-type-letter {
          font-size: 14px;
          font-weight: 900;
          color: #F26F21;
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
           DIALOGUE DOSSIER
        ================================================== */

        .folder-dialog-overlay {
          position: fixed;

          inset: 0;

          z-index: 50;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 20px;

          background:
            rgba(0,0,0,0.65);

          backdrop-filter: blur(5px);
        }

        .folder-dialog {
          width: 100%;
          max-width: 420px;

          padding: 24px;

          border:
            1px solid rgba(255,255,255,0.1);

          border-radius: 12px;

          background:
            #15171b;

          box-shadow:
            0 25px 70px
            rgba(0,0,0,0.5);
        }

        .folder-dialog-title {
          color: #f1f1f1;

          font-size: 16px;
          font-weight: 800;
        }

        .folder-dialog-subtitle {
          margin-top: 7px;

          color: #666a70;

          font-size: 10px;
          line-height: 1.5;
        }

        .folder-name-input {
          width: 100%;
          height: 44px;

          margin-top: 20px;

          padding:
            0 13px;

          border:
            1px solid rgba(255,255,255,0.1);

          border-radius: 7px;

          outline: none;

          background:
            rgba(7,8,10,0.8);

          color: #eeeeee;

          font-family: inherit;
          font-size: 12px;

          transition:
            all 0.2s ease;
        }

        .folder-name-input::placeholder {
          color: #55585d;
        }

        .folder-name-input:focus {
          border-color:
            rgba(242,111,33,0.55);

          box-shadow:
            0 0 0 3px
            rgba(242,111,33,0.07);
        }

        .folder-dialog-actions {
          display: flex;
          justify-content: flex-end;

          gap: 8px;

          margin-top: 20px;
        }

        .folder-cancel-button,
        .folder-create-button {
          height: 36px;

          padding:
            0 15px;

          border-radius: 7px;

          font-family: inherit;
          font-size: 10px;
          font-weight: 700;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .folder-cancel-button {
          border:
            1px solid rgba(255,255,255,0.09);

          background: transparent;

          color: #777a80;
        }

        .folder-cancel-button:hover {
          color: #c5c5c5;

          border-color:
            rgba(255,255,255,0.18);
        }

        .folder-create-button {
          border:
            1px solid rgba(242,111,33,0.45);

          background:
            rgba(242,111,33,0.1);

          color: #F26F21;
        }

        .folder-create-button:hover {
          border-color:
            rgba(242,111,33,0.75);

          background:
            rgba(242,111,33,0.16);
        }

        .folder-cancel-button:disabled,
        .folder-create-button:disabled {
          opacity: 0.5;
          cursor: wait;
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