import { useEffect, useRef, useState } from 'react';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10 Mo

// Champ "image de fond" reutilisable (Site / Block / Convoyeur).
//
// Props :
//   file         : fichier choisi (File) ou null
//   currentUrl   : URL complete de l'image actuelle (mode modification) ou ''
//   onChange     : (file) => void     -> nouvelle image choisie
//   onRemove     : () => void         -> image retiree
//   onError      : (message) => void  -> format / taille invalide
//   disabled     : bool
function ImageUploadField({
  file,
  currentUrl,
  onChange,
  onRemove,
  onError,
  disabled = false
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');

  // Apercu local de l'image choisie
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shownUrl = previewUrl || currentUrl || '';

  const handleSelect = (e) => {
    const selected = e.target.files?.[0];

    e.target.value = '';

    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      if (onError) {
        onError('Format non autorisé. Utilisez JPG, PNG ou WEBP.');
      }
      return;
    }

    if (selected.size > MAX_SIZE) {
      if (onError) {
        onError("L'image est trop volumineuse (10 Mo maximum).");
      }
      return;
    }

    if (onError) onError('');

    onChange(selected);
  };

  return (
    <div className="image-field">

      <span className="image-field-label">
        IMAGE DE FOND (OPTIONNEL)
      </span>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleSelect}
        style={{ display: 'none' }}
        disabled={disabled}
      />

      {shownUrl ? (

        <div className="image-field-preview">

          <img
            src={shownUrl}
            alt="Aperçu"
            className="image-field-preview-img"
          />

          <div className="image-field-preview-overlay"></div>

          <button
            type="button"
            className="image-field-remove"
            onClick={onRemove}
            disabled={disabled}
            title="Retirer l'image"
            aria-label="Retirer l'image"
          >
            ×
          </button>

          <button
            type="button"
            className="image-field-change"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
          >
            Changer l'image
          </button>

        </div>

      ) : (

        <button
          type="button"
          className="image-field-empty"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >

          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>

          <span>Ajouter une image</span>

          <small>JPG • PNG • WEBP</small>

        </button>

      )}

      <style>{`

        .image-field {
          margin-bottom: 20px;
        }

        .image-field-label {
          display: block;

          margin-bottom: 8px;

          color: #85878b;

          font-size: 9px;
          font-weight: 800;

          letter-spacing: 1.5px;
        }

        .image-field-empty {
          width: 100%;
          height: 110px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          gap: 6px;

          border:
            1px dashed rgba(242,111,33,0.35);

          border-radius: 8px;

          background:
            rgba(242,111,33,0.025);

          color: #F26F21;

          font-family: inherit;
          font-size: 11px;
          font-weight: 700;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .image-field-empty small {
          color: #707379;

          font-size: 9px;
          font-weight: 600;

          letter-spacing: 1px;
        }

        .image-field-empty:hover:not(:disabled) {
          border-color:
            rgba(242,111,33,0.75);

          background:
            rgba(242,111,33,0.06);
        }

        .image-field-empty:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* Apercu : meme rendu que la carte
           (flou 0.6px + opacite 0.90 + voile sombre) */

        .image-field-preview {
          position: relative;

          width: 100%;
          height: 110px;

          overflow: hidden;

          border:
            1px solid rgba(255,255,255,0.075);

          border-radius: 8px;

          background: #111316;
        }

        .image-field-preview-img {
          width: 100%;
          height: 100%;

          object-fit: cover;
          object-position: center;

          display: block;

          opacity: 0.90;

          filter: blur(0.6px);

          transform: scale(1.02);
        }

        .image-field-preview-overlay {
          position: absolute;
          inset: 0;

          background:
            linear-gradient(
              145deg,
              rgba(7,9,11,0.25),
              rgba(7,9,11,0.48)
            );

          pointer-events: none;
        }

        .image-field-remove {
          position: absolute;
          top: 8px;
          right: 8px;

          width: 26px;
          height: 26px;

          display: flex;
          align-items: center;
          justify-content: center;

          border:
            1px solid rgba(255,255,255,0.15);

          border-radius: 6px;

          background:
            rgba(10,11,13,0.75);

          color: #e9e9e9;

          font-size: 16px;
          line-height: 1;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .image-field-remove:hover:not(:disabled) {
          color: #e88989;

          border-color:
            rgba(220,70,70,0.4);
        }

        .image-field-change {
          position: absolute;
          left: 8px;
          bottom: 8px;

          height: 26px;

          padding: 0 10px;

          border:
            1px solid rgba(255,255,255,0.15);

          border-radius: 6px;

          background:
            rgba(10,11,13,0.75);

          color: #e9e9e9;

          font-family: inherit;
          font-size: 10px;
          font-weight: 700;

          cursor: pointer;

          transition:
            all 0.2s ease;
        }

        .image-field-change:hover:not(:disabled) {
          color: #F26F21;

          border-color:
            rgba(242,111,33,0.4);
        }

      `}</style>

    </div>
  );
}

export default ImageUploadField;