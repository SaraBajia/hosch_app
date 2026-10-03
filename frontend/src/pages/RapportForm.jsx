import { useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import logo from '../assets/logo.jpeg';

const SERVER_URL = 'https://hosh-backend.bonto.run';

const TYPE_LABELS = {
  intervention: 'Rapport des interventions',
  controle: 'Rapport de contrôle',
  anomalie: 'Rapport des anomalies',
};

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

// Retourne l'URL complète du fichier.
// Fonctionne avec une URL relative ou absolue.
function getFileUrl(url) {
  if (!url) return '';

  if (
    url.startsWith('http://') ||
    url.startsWith('https://')
  ) {
    return url;
  }

  return `${SERVER_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

// Prépare un fichier déjà enregistré en base de données
// pour pouvoir l'afficher dans le formulaire de modification.
function createExistingFile(url) {
  if (!url) return null;

  const cleanUrl = url.split('?')[0];
  const parts = cleanUrl.split('/');
  const fileName =
    decodeURIComponent(parts[parts.length - 1]) ||
    'Fichier existant';

  return {
    url,
    name: fileName,
    size: null,
    existing: true,
  };
}

// Champ de fichier réutilisable : bouton "+ Ajouter", preview, nom/taille,
// possibilité de changer le fichier, validation avec message français.
function FileField({
  label,
  kind,
  accept,
  previewKind,
  value,
  onUploaded,
  onError,
}) {
  const [uploading, setUploading] = useState(false);

  const inputId = `file-${kind}-${label}`;

  const handleSelect = async (e) => {
    const file = e.target.files[0];

    // Permet de sélectionner à nouveau le même fichier
    e.target.value = '';

    if (!file) return;

    onError('');

    /*
     * IMPORTANT :
     *
     * On crée un aperçu local uniquement pour les images.
     *
     * Pour les vidéos et les PDF, on utilise directement
     * le fichier enregistré sur le serveur après upload.
     *
     * Cela évite les erreurs du type :
     * ERR_REQUEST_RANGE_NOT_SATISFIABLE
     * avec les URLs blob: locales.
     */
    const localPreview =
      previewKind === 'image'
        ? URL.createObjectURL(file)
        : null;

    setUploading(true);

    const formData = new FormData();

    /*
     * IMPORTANT :
     *
     * "kind" doit être ajouté AVANT "file".
     *
     * Le backend Multer utilise req.body.kind
     * pendant le traitement du fichier.
     */
    formData.append('kind', kind);
    formData.append('file', file);

    try {
      /*
       * Ne pas définir manuellement Content-Type.
       *
       * Axios ajoute automatiquement :
       * multipart/form-data + boundary
       */
      const res = await api.post('/upload', formData);

      onUploaded({
        url: res.data.url,
        name: res.data.name,
        size: res.data.size,
        preview: localPreview,
        existing: false,
      });
    } catch (err) {
      console.error('Erreur upload :', err);

      console.error(
        'Réponse serveur :',
        err?.response?.data
      );

      /*
       * Si l'upload échoue et qu'un blob preview
       * a été créé pour une image, on le libère.
       */
      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }

      onError(
        err.response?.data?.message ||
          "Erreur lors de l'envoi du fichier."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="file-field">
      <label className="file-label">
        {label}
      </label>

      {!value && !uploading && (
        <label
          htmlFor={inputId}
          className="file-drop"
        >
          <input
            id={inputId}
            type="file"
            accept={accept}
            onChange={handleSelect}
            hidden
          />

          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>

          <span>Ajouter</span>
        </label>
      )}

      {uploading && (
        <div className="file-drop file-drop-loading">
          <span>Envoi en cours...</span>
        </div>
      )}

      {value && !uploading && (
        <div className="file-preview">

          {/* ==============================
              IMAGE
              ============================== */}

          {previewKind === 'image' && (
            <img
              src={
                value.preview ||
                getFileUrl(value.url)
              }
              alt={label}
            />
          )}

          {/* ==============================
              VIDEO
              ============================== */}

          {previewKind === 'video' && (
            <video
              src={getFileUrl(value.url)}
              controls
              preload="metadata"
            />
          )}

          {/* ==============================
              PDF
              ============================== */}

          {previewKind === 'pdf' && (
            <div className="file-pdf">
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
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
            </div>
          )}

          <div className="file-meta">
            <span className="file-name">
              {value.name}
            </span>

            {value.size ? (
              <span className="file-size">
                {formatSize(value.size)}
              </span>
            ) : null}
          </div>

          <label
            htmlFor={inputId}
            className="file-change"
          >
            <input
              id={inputId}
              type="file"
              accept={accept}
              onChange={handleSelect}
              hidden
            />

            Changer
          </label>
        </div>
      )}
    </div>
  );
}

function RapportForm() {
  const navigate = useNavigate();

  const {
    siteId,
    convoyeurId,
    type,
  } = useParams();

  const location = useLocation();

  const siteName =
    location.state?.siteName || '';

  const nodeName =
    location.state?.nodeName || '';

  const convoyeurNom =
    location.state?.convoyeurNom || '';

  const branchPath =
    location.state?.branchPath || '';

  // Rapport transmis depuis Archives lorsqu'on clique
  // sur "Modifier le rapport".
  const editingRapport =
    location.state?.editRapport || null;

  const isEditing =
    Boolean(editingRapport?.id);

  // Le dernier élément du branchPath correspond
  // au block / sous-block actuel.
  //
  // En mode modification, si branchPath n'est pas transmis,
  // on utilise directement branch_id du rapport existant.
  const branchId = branchPath
    ? Number(
        branchPath
          .split('/')
          .filter(Boolean)
          .pop()
      )
    : (
        editingRapport?.branch_id !== null &&
        editingRapport?.branch_id !== undefined
      )
      ? Number(editingRapport.branch_id)
      : null;

  // Chemin des archives auquel on revient apres modification
  // (transmis par Archives, sinon branch_id du rapport).
  const archivePath =
    location.state?.archivePath ??
    (editingRapport?.branch_id
      ? String(editingRapport.branch_id)
      : '');

  const archivesUrl =
    `/sites/${siteId}/archives${archivePath ? '/' + archivePath : ''}`;

  const isPdfType =
    type === 'controle' ||
    type === 'anomalie';

  const label =
    TYPE_LABELS[type] || 'Rapport';

  // ======================================================
  // INFORMATIONS DU FORMULAIRE
  // ======================================================

  const [form, setForm] = useState(() => ({
    date_rapport:
      editingRapport?.date_rapport
        ? String(editingRapport.date_rapport).slice(0, 10)
        : '',

    convoyeur_nom:
      editingRapport?.convoyeur_nom ||
      convoyeurNom,

    contact_nom:
      editingRapport?.contact_nom || '',

    contact_fonction:
      editingRapport?.contact_fonction || '',

    contact_numero:
      editingRapport?.contact_numero || '',

    intervention_texte:
      editingRapport?.intervention_texte || '',

    remarque:
      editingRapport?.remarque || '',
  }));

  // ======================================================
  // FICHIERS EXISTANTS / NOUVEAUX
  // ======================================================

  const [autorisation, setAutorisation] =
    useState(() =>
      createExistingFile(
        editingRapport?.autorisation_image_url
      )
    );

  /*
   * PHOTOS
   *
   * Au départ :
   * - s'il existe déjà des photos, on les affiche
   * - une case vide est ajoutée à la fin
   * - s'il n'existe aucune photo, une seule case vide apparaît
   *
   * Lorsqu'une case vide reçoit une photo,
   * une nouvelle case vide apparaît automatiquement.
   */
  const [photos, setPhotos] = useState(() => {
    const existingPhotos =
      editingRapport?.photos || [];

    const result = existingPhotos
      .map((photo) => {
        if (!photo) return null;

        if (typeof photo === 'string') {
          return createExistingFile(photo);
        }

        return createExistingFile(
          photo.photo_url
        );
      })
      .filter(Boolean);

    /*
     * Compatibilité avec les anciens rapports
     * qui possèdent uniquement photo_url.
     */
    if (
      result.length === 0 &&
      editingRapport?.photo_url
    ) {
      result.push(
        createExistingFile(
          editingRapport.photo_url
        )
      );
    }

    /*
     * Toujours garder une case vide à la fin
     * pour permettre d'ajouter une nouvelle photo.
     */
    result.push(null);

    return result;
  });

  const [video, setVideo] =
    useState(() =>
      createExistingFile(
        editingRapport?.video_url
      )
    );

  const [pdf, setPdf] =
    useState(() =>
      createExistingFile(
        editingRapport?.pdf_url
      )
    );

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );

  // ======================================================
  // MODIFICATION DES CHAMPS
  // ======================================================

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // ======================================================
  // AJOUT DYNAMIQUE DES PHOTOS
  // ======================================================

  const handlePhotoUploaded = (index, file) => {
    setPhotos((prev) => {
      const updated = [...prev];

      updated[index] = file;

      /*
       * Si l'utilisateur vient de remplir
       * la dernière case vide, on crée
       * automatiquement une nouvelle case.
       */
      if (
        index === prev.length - 1 &&
        file
      ) {
        updated.push(null);
      }

      return updated;
    });
  };

  // ======================================================
  // RETOUR
  // ======================================================

  const goBack = () => {
    // Si on est arrivé depuis Archives,
    // Annuler retourne vers les archives du convoyeur.
    if (isEditing) {
      navigate(
        archivesUrl,
        {
          state: {
            siteName,
            nodeName,
            convoyeurNom,
          },
        }
      );

      return;
    }

    // Comportement normal pour la création d'un rapport.
    navigate(
      `/sites/${siteId}/convoyeur/${convoyeurId}/reports`,
      {
        state: {
          siteName,
          nodeName,
          convoyeurId,
          convoyeurNom,
          branchPath,
        },
      }
    );
  };

  // ======================================================
  // ENREGISTREMENT / MODIFICATION
  // ======================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');

    // ----------------------------------------------------
    // VALIDATION
    // ----------------------------------------------------

    if (!form.date_rapport) {
      setError('La date est obligatoire.');
      return;
    }

    if (!form.convoyeur_nom.trim()) {
      setError(
        'Le nom du convoyeur est obligatoire.'
      );
      return;
    }

    if (!form.contact_nom.trim()) {
      setError(
        'Le nom du contact est obligatoire.'
      );
      return;
    }

    if (!form.contact_fonction.trim()) {
      setError(
        'La fonction du contact est obligatoire.'
      );
      return;
    }

    if (!form.contact_numero.trim()) {
      setError(
        'Le numéro du contact est obligatoire.'
      );
      return;
    }

    if (!form.intervention_texte.trim()) {
      setError(
        "Le champ « L'intervention » est obligatoire."
      );
      return;
    }

    setSaving(true);

    try {
      /*
       * On récupère uniquement les photos qui
       * possèdent réellement une URL.
       *
       * La dernière case vide n'est donc pas envoyée.
       */
      const selectedPhotos = photos.filter(
        (photo) => photo?.url
      );

      const payload = {
        societe_id: Number(siteId),

        branch_id: branchId,

        convoyeur_id: Number(convoyeurId),

        type,

        date_rapport:
          form.date_rapport,

        convoyeur_nom:
          form.convoyeur_nom,

        contact_nom:
          form.contact_nom,

        contact_fonction:
          form.contact_fonction,

        contact_numero:
          form.contact_numero,

        intervention_texte:
          form.intervention_texte,

        remarque:
          form.remarque,

        autorisation_image_url:
          autorisation?.url || null,

        /*
         * On garde photo_url pour la compatibilité
         * avec les anciens rapports.
         *
         * La première photo devient la photo principale.
         */
        photo_url:
          selectedPhotos[0]?.url || null,

        /*
         * Toutes les photos sont maintenant
         * enregistrées dans rapport_photos.
         */
        photos:
          selectedPhotos.map(
            (photo) => photo.url
          ),

        video_url:
          video?.url || null,

        pdf_url:
          isPdfType
            ? pdf?.url || null
            : null,
      };

      // ==================================================
      // MODE MODIFICATION
      // ==================================================

      if (isEditing) {
        await api.put(
          `/rapports/${editingRapport.id}`,
          payload
        );

        setSuccess(true);

        setTimeout(() => {
          navigate(
            archivesUrl,
            {
              state: {
                siteName,
                nodeName,
                convoyeurNom:
                  form.convoyeur_nom,
              },
            }
          );
        }, 1600);

        return;
      }

      // ==================================================
      // MODE CRÉATION
      // ==================================================

      await api.post(
        '/rapports',
        payload
      );

      setSuccess(true);

      setTimeout(() => {
        navigate(
          `/sites/${siteId}/convoyeur/${convoyeurId}/reports`,
          {
            state: {
              siteName,
              nodeName,
              convoyeurId,
              convoyeurNom,
              branchPath,
            },
          }
        );
      }, 1600);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (
            isEditing
              ? "Erreur lors de la modification du rapport."
              : "Erreur lors de l'enregistrement du rapport."
          )
      );
    } finally {
      setSaving(false);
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

  return (
    <div className="rf-page">
      <div className="background-grid"></div>

      <header className="rf-header">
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

      <div className="rf-content-aligner">
        <main className="rf-main">

          <button
            className="back-link"
            onClick={goBack}
          >
            ← Retour
          </button>

          <p className="rf-breadcrumb">
            {siteName}
            {nodeName
              ? ` / ${nodeName}`
              : ''}
          </p>

          <h1 className="rf-title">
            {label.toUpperCase()}
          </h1>

          <div className="rf-card">
            <div className="card-top-line"></div>

            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}

            {success && (
              <div className="success-message">
                <span>✓</span>

                {isEditing
                  ? 'Rapport modifié avec succès.'
                  : 'Rapport enregistré avec succès.'}

                Redirection...
              </div>
            )}

            {!success && (
              <form
                onSubmit={handleSubmit}
                autoComplete="off"
              >

                <p className="section-title">
                  Informations du convoyeur
                </p>

                <div className="form-row">

                  <div className="form-group">
                    <label htmlFor="date_rapport">
                      DATE
                    </label>

                    <input
                      id="date_rapport"
                      type="date"
                      name="date_rapport"
                      value={form.date_rapport}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="convoyeur_nom">
                      NOM DU CONVOYEUR
                    </label>

                    <input
                      id="convoyeur_nom"
                      type="text"
                      name="convoyeur_nom"
                      value={form.convoyeur_nom}
                      onChange={handleChange}
                      placeholder="Ex: D31"
                    />
                  </div>

                </div>

                <div className="contact-section">

                  <label className="contact-main-label">
                    CONTACT
                  </label>

                  <div className="contact-fields">

                    <div className="form-group contact-group">
                      <label htmlFor="contact_nom">
                        NOM
                      </label>

                      <input
                        id="contact_nom"
                        type="text"
                        name="contact_nom"
                        value={form.contact_nom}
                        onChange={handleChange}
                        placeholder="Nom"
                      />
                    </div>

                    <div className="form-group contact-group">
                      <label htmlFor="contact_fonction">
                        FONCTION
                      </label>

                      <input
                        id="contact_fonction"
                        type="text"
                        name="contact_fonction"
                        value={
                          form.contact_fonction
                        }
                        onChange={handleChange}
                        placeholder="Fonction"
                      />
                    </div>

                    <div className="form-group contact-group">
                      <label htmlFor="contact_numero">
                        NUMÉRO
                      </label>

                      <input
                        id="contact_numero"
                        type="tel"
                        name="contact_numero"
                        value={
                          form.contact_numero
                        }
                        onChange={handleChange}
                        placeholder="Numéro"
                      />
                    </div>

                  </div>
                </div>

                <p className="section-title">
                  Intervention
                </p>

                <div className="form-group">

                  <label htmlFor="intervention_texte">
                    L'INTERVENTION
                  </label>

                  <textarea
                    id="intervention_texte"
                    name="intervention_texte"
                    rows="3"
                    value={
                      form.intervention_texte
                    }
                    onChange={handleChange}
                    placeholder="Décrivez l'intervention..."
                  />

                </div>

                <div className="form-group">

                  <label htmlFor="remarque">
                    REMARQUE
                  </label>

                  <textarea
                    id="remarque"
                    name="remarque"
                    rows="3"
                    value={form.remarque}
                    onChange={handleChange}
                    placeholder="Remarques éventuelles..."
                  />

                </div>

                <p className="section-title">
                  Documents et médias
                </p>

                {/* ==============================
                    AUTORISATION / PDF / VIDÉO
                    ============================== */}

                <div className="files-grid">

                  <FileField
                    label="AUTORISATION DE TRAVAIL"
                    kind="autorisation"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    previewKind="image"
                    value={autorisation}
                    onUploaded={setAutorisation}
                    onError={setError}
                  />

                  {isPdfType && (
                    <FileField
                      label="PDF"
                      kind="pdf"
                      accept=".pdf,application/pdf"
                      previewKind="pdf"
                      value={pdf}
                      onUploaded={setPdf}
                      onError={setError}
                    />
                  )}

                  <FileField
                    label="VIDÉO"
                    kind="video"
                    accept="video/mp4,video/webm,video/quicktime"
                    previewKind="video"
                    value={video}
                    onUploaded={setVideo}
                    onError={setError}
                  />

                </div>

                {/* ==============================
                    PHOTOS
                    ============================== */}

                <div className="files-grid">

                  {photos.map((photo, index) => (
                    <FileField
                      key={index}
                      label={`PHOTO ${index + 1}`}
                      kind="photo"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      previewKind="image"
                      value={photo}
                      onUploaded={(file) =>
                        handlePhotoUploaded(
                          index,
                          file
                        )
                      }
                      onError={setError}
                    />
                  ))}

                </div>

                <div className="rf-actions">

                  <button
                    type="button"
                    className="rf-cancel"
                    onClick={goBack}
                  >
                    Annuler
                  </button>

                  <button
                    type="submit"
                    className="rf-submit"
                    disabled={saving}
                  >
                    {saving
                      ? (
                        isEditing
                          ? 'MODIFICATION...'
                          : 'ENREGISTREMENT...'
                      )
                      : (
                        isEditing
                          ? 'MODIFIER'
                          : 'ENREGISTRER'
                      )}
                  </button>

                </div>

              </form>
            )}

          </div>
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
            {user.role === 'admin'
              ? 'Administrateur'
              : 'Technicien'}
          </span>

        </div>

      </div>

      <footer className="rf-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      <style>{`
        * {
          box-sizing: border-box;
        }

        .rf-page {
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
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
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

        .rf-header {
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

        .rf-content-aligner {
          max-width: 900px;
          margin: 0 auto;
          position: relative;
        }

        .rf-main {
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
          padding: 0;
          transition: color 0.2s ease;
        }

        .back-link:hover {
          color: #F26F21;
        }

        .rf-breadcrumb {
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          margin: 0 0 6px;
          text-transform: uppercase;
        }

        .rf-title {
          color: #f4f4f4;
          font-size: 24px;
          font-weight: 800;
          margin: 0 0 24px;
          letter-spacing: 0.5px;
        }

        .rf-card {
          position: relative;
          padding: 32px 36px 30px;
          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.97),
              rgba(14,16,19,0.97)
            );
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          box-shadow:
            0 28px 80px rgba(0,0,0,0.48),
            0 0 0 1px rgba(255,255,255,0.015);
        }

        .card-top-line {
          position: absolute;
          top: -1px;
          left: 32px;
          right: 32px;
          height: 2px;
          background:
            linear-gradient(
              90deg,
              transparent,
              #F26F21,
              transparent
            );
          opacity: 0.9;
        }

        .section-title {
          color: #F26F21;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin: 0 0 16px;
          padding-bottom: 10px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }

        .rf-card form > .section-title:not(:first-child) {
          margin-top: 28px;
        }

        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 18px;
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
          flex-shrink: 0;
        }

        .success-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 18px;
          padding: 12px;
          border: 1px solid rgba(88,169,120,0.3);
          background: rgba(88,169,120,0.08);
          border-radius: 6px;
          color: #7fc99a;
          font-size: 13px;
        }

        .success-message span {
          width: 18px;
          height: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 50%;
          background: rgba(88,169,120,0.2);
          font-weight: 700;
        }

        .form-row {
          display: flex;
          gap: 18px;
        }

        .form-row .form-group {
          flex: 1;
        }

        .form-group {
          margin-bottom: 18px;
        }

        .form-group label {
          display: block;
          margin-bottom: 8px;
          color: #a8a9ac;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }

        .form-group input[type="text"],
        .form-group input[type="date"],
        .form-group input[type="tel"] {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border: 1px solid #292c31;
          border-radius: 6px;
          outline: none;
          background: #101216;
          color: #ededed;
          font-size: 13px;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .form-group input:focus,
        .form-group textarea:focus {
          border-color: rgba(242,111,33,0.7);
          box-shadow:
            0 0 0 3px rgba(242,111,33,0.07);
        }

        .form-group input::placeholder,
        .form-group textarea::placeholder {
          color: #51545a;
        }

        .form-group textarea {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid #292c31;
          border-radius: 6px;
          outline: none;
          background: #101216;
          color: #ededed;
          font-size: 13px;
          resize: vertical;
          font-family: inherit;
        }

        /* ==============================
           CONTACT
           ============================== */

        .contact-section {
          margin-top: 2px;
          margin-bottom: 4px;
        }

        .contact-main-label {
          display: block;
          margin-bottom: 10px;
          color: #a8a9ac;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }

        .contact-fields {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 12px;
        }

        .contact-group {
          margin-bottom: 0;
        }

        .contact-group label {
          font-size: 9px;
          margin-bottom: 6px;
          color: #73757A;
          letter-spacing: 1px;
        }

        .contact-group input[type="text"],
        .contact-group input[type="tel"] {
          height: 40px;
          padding: 0 11px;
          font-size: 12px;
        }

        .files-grid {
          display: grid;
          grid-template-columns:
            repeat(
              auto-fit,
              minmax(190px, 1fr)
            );
          gap: 16px;
          margin-bottom: 8px;
        }

        .file-field {
          display: flex;
          flex-direction: column;
        }

        .file-label {
          display: block;
          margin-bottom: 8px;
          color: #a8a9ac;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }

        .file-drop {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 120px;
          border: 1.5px dashed rgba(255,255,255,0.15);
          border-radius: 8px;
          cursor: pointer;
          color: #85878b;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.5px;
          transition: all 0.2s ease;
        }

        .file-drop:hover {
          border-color: rgba(242,111,33,0.5);
          color: #F26F21;
          background: rgba(242,111,33,0.04);
        }

        .file-drop-loading {
          cursor: default;
          color: #85878b;
        }

        .file-drop-loading:hover {
          border-color: rgba(255,255,255,0.15);
          color: #85878b;
          background: none;
        }

        .file-preview {
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          overflow: hidden;
          background: #101216;
        }

        .file-preview img,
        .file-preview video {
          width: 100%;
          height: 100px;
          object-fit: cover;
          display: block;
        }

        .file-pdf {
          height: 100px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
        }

        .file-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 8px 10px;
          border-top: 1px solid rgba(255,255,255,0.06);
        }

        .file-name {
          color: #ededed;
          font-size: 11px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .file-size {
          color: #5e6166;
          font-size: 10px;
        }

        .file-change {
          display: block;
          text-align: center;
          padding: 7px;
          cursor: pointer;
          color: #F26F21;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.5px;
          border-top: 1px solid rgba(255,255,255,0.06);
          transition: background 0.2s ease;
        }

        .file-change:hover {
          background: rgba(242,111,33,0.06);
        }

        .rf-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 26px;
          padding-top: 22px;
          border-top: 1px solid rgba(255,255,255,0.06);
        }

        .rf-cancel,
        .rf-submit {
          padding: 13px 28px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .rf-cancel {
          background: transparent;
          color: #85878b;
          border: 1px solid rgba(255,255,255,0.12);
        }

        .rf-cancel:hover {
          color: #f1f1f1;
          border-color: rgba(255,255,255,0.25);
        }

        .rf-submit {
          background: #F26F21;
          color: #111;
          border: 1px solid #F26F21;
        }

        .rf-submit:hover:not(:disabled) {
          background: #ff7b2e;
          box-shadow:
            0 8px 24px rgba(242,111,33,0.18);
        }

        .rf-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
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

        .rf-footer {
          position: relative;
          z-index: 2;
          text-align: center;
          padding: 20px;
          color: #414348;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 1px;
        }

        @media (max-width: 700px) {

          .rf-header {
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

          .rf-main {
            padding: 32px 16px 120px;
          }

          .rf-card {
            padding: 24px 20px 22px;
          }

          .form-row {
            flex-direction: column;
            gap: 0;
          }

          .contact-fields {
            grid-template-columns: 1fr;
            gap: 0;
          }

          .contact-group {
            margin-bottom: 14px;
          }

          .rf-actions {
            flex-direction: column-reverse;
          }

          .rf-cancel,
          .rf-submit {
            width: 100%;
            text-align: center;
          }

          .user-info-block-reference {
            left: 16px;
            bottom: 16px;
            padding: 8px 14px 8px 8px;
          }
        }
      `}</style>
    </div>
  );
}

export default RapportForm;