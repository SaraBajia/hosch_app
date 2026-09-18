import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import logo from '../assets/logo.jpeg';

// Correction de l'icône par défaut de Leaflet
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// ReportsMenu represente le niveau "rapports"
// pour un convoyeur selectionne.
function ReportsMenu() {
  const navigate = useNavigate();

  const { siteId, convoyeurId } =
    useParams();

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
  const editRapport =
    location.state?.editRapport || null;

  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );

  const isAdmin =
    user.role === 'admin';

  // ======================================================
  // REDIRECTION VERS LE FORMULAIRE EN MODE MODIFICATION
  // ======================================================

  useEffect(() => {
    if (
      !editRapport?.id ||
      !convoyeurId
    ) {
      return;
    }

    // Le type du rapport existant détermine
    // automatiquement le formulaire à ouvrir.
    const reportType =
      editRapport.type;

    if (!reportType) {
      return;
    }

    navigate(
      `/sites/${siteId}/convoyeur/${convoyeurId}/rapport/${reportType}`,
      {
        replace: true,
        state: {
          siteName,
          nodeName,
          convoyeurId,
          convoyeurNom:
            editRapport.convoyeur_nom ||
            convoyeurNom,
          branchPath,
          editRapport,
        },
      }
    );
  }, [
    editRapport,
    siteId,
    convoyeurId,
    navigate,
    siteName,
    nodeName,
    convoyeurNom,
    branchPath,
  ]);

  // ======================================================
  // LOCATION DU CONVOYEUR
  // ======================================================

  const [savedLocation, setSavedLocation] =
    useState(null);

  const [currentLocation, setCurrentLocation] =
    useState(null);

  const [locationLoading, setLocationLoading] =
    useState(true);

  const [gettingLocation, setGettingLocation] =
    useState(false);

  const [savingLocation, setSavingLocation] =
    useState(false);

  const [locationMessage, setLocationMessage] =
    useState('');

  const [locationError, setLocationError] =
    useState('');

  // ======================================================
  // CHARGER LA POSITION ENREGISTREE
  // ======================================================

  useEffect(() => {
    const loadConvoyeurLocation =
      async () => {
        try {
          setLocationLoading(true);
          setLocationError('');

          const response =
            await api.get(
              `/convoyeurs/${convoyeurId}`
            );

          const data =
            response.data;

          if (
            data.latitude !== null &&
            data.latitude !== undefined &&
            data.longitude !== null &&
            data.longitude !== undefined
          ) {
            const latitude =
              Number(data.latitude);

            const longitude =
              Number(data.longitude);

            if (
              Number.isFinite(latitude) &&
              Number.isFinite(longitude)
            ) {
              setSavedLocation({
                latitude,
                longitude,
              });
            }
          }
        } catch (error) {
          console.error(
            'Erreur chargement position convoyeur :',
            error
          );

          setLocationError(
            'Impossible de charger la position enregistrée.'
          );
        } finally {
          setLocationLoading(false);
        }
      };

    if (convoyeurId) {
      loadConvoyeurLocation();
    }
  }, [convoyeurId]);

  // ======================================================
  // UTILISER MA POSITION ACTUELLE
  // ======================================================

  const getCurrentLocation = () => {
    setLocationError('');
    setLocationMessage('');

    if (!navigator.geolocation) {
      setLocationError(
        'La géolocalisation n’est pas disponible sur cet appareil.'
      );

      return;
    }

    setGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude =
          position.coords.latitude;

        const longitude =
          position.coords.longitude;

        setCurrentLocation({
          latitude,
          longitude,
        });

        setGettingLocation(false);

        setLocationMessage(
          'Position actuelle récupérée. Cliquez sur « Enregistrer cette position » pour la sauvegarder.'
        );
      },
      (error) => {
        console.error(
          'Erreur géolocalisation :',
          error
        );

        let message =
          'Impossible de récupérer votre position.';

        if (error.code === 1) {
          message =
            'L’autorisation de localisation a été refusée.';
        } else if (error.code === 2) {
          message =
            'La position actuelle n’est pas disponible.';
        } else if (error.code === 3) {
          message =
            'La récupération de la position a pris trop de temps.';
        }

        setLocationError(message);
        setGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // ======================================================
  // ENREGISTRER LA POSITION
  // ======================================================

  const saveLocation = async () => {
    if (!currentLocation) {
      setLocationError(
        'Veuillez d’abord récupérer votre position actuelle.'
      );

      return;
    }

    try {
      setSavingLocation(true);
      setLocationError('');
      setLocationMessage('');

      const response =
        await api.put(
          `/convoyeurs/${convoyeurId}/location`,
          {
            latitude:
              currentLocation.latitude,

            longitude:
              currentLocation.longitude,
          }
        );

      const data =
        response.data;

      setSavedLocation({
        latitude:
          Number(data.latitude),

        longitude:
          Number(data.longitude),
      });

      setCurrentLocation(null);

      setLocationMessage(
        'La position du convoyeur a été enregistrée avec succès.'
      );
    } catch (error) {
      console.error(
        'Erreur enregistrement position :',
        error
      );

      setLocationError(
        error.response?.data?.message ||
          error.message ||
          'Erreur lors de l’enregistrement de la position.'
      );
    } finally {
      setSavingLocation(false);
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
  // RETOUR AUX CONVOYEURS
  // ======================================================

  const goBack = () => {
    navigate(
      `/sites/${siteId}/convoyeurs${
        branchPath
          ? '/' + branchPath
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

  // ======================================================
  // RAPPORT
  // ======================================================

  const goToForm = (type) => {
    navigate(
      `/sites/${siteId}/convoyeur/${convoyeurId}/rapport/${type}`,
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
  // TYPES DE RAPPORT
  // ======================================================

  const reportTypes = [
    {
      type: 'intervention',
      label: 'Rapport des interventions',
      desc: 'Suivi des interventions réalisées',
    },
    {
      type: 'controle',
      label: 'Rapport de contrôle',
      desc: 'Contrôles périodiques et vérifications',
    },
    {
      type: 'anomalie',
      label: 'Rapport des anomalies',
      desc: 'Signalement des anomalies détectées',
    },
  ];

  // ======================================================
  // POSITION À AFFICHER SUR LA CARTE
  // ======================================================

  const mapLocation =
    currentLocation ||
    savedLocation;

  return (
    <div className="rm-page">
      <div className="background-grid"></div>

      <header className="rm-header">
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

      <div className="rm-content-aligner">
        <main className="rm-main">
          <button
            className="back-link"
            onClick={goBack}
          >
            ← Retour
          </button>

          <p className="rm-label">
            {siteName}

            {nodeName
              ? ` / ${nodeName}`
              : ''}
          </p>

          <h1 className="rm-title">
            Rapports
          </h1>

          <p className="rm-subtitle">
            Convoyeur : {convoyeurNom || '...'}
          </p>

          {/* ======================================================
              RAPPORTS
          ====================================================== */}

          <div className="rm-grid">
            {reportTypes.map((r) => (
              <div
                key={r.type}
                className="rm-card"
                onClick={() =>
                  goToForm(r.type)
                }
              >
                <div className="rm-card-top">
                  <div className="rm-icon">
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
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />

                      <path d="M14 2v6h6" />

                      <path d="M9 13h6M9 17h6" />
                    </svg>
                  </div>

                  <span className="rm-arrow">
                    →
                  </span>
                </div>

                <h3>
                  {r.label}
                </h3>

                <p className="rm-card-desc">
                  {r.desc}
                </p>
              </div>
            ))}
          </div>

          {/* ======================================================
              LOCATION DU CONVOYEUR
          ====================================================== */}

          <section className="location-section">
            <div className="location-header">
              <div>
                <p className="location-label">
                  GPS
                </p>

                <h2 className="location-title">
                  Position GPS
                </h2>

                <p className="location-description">
                  Enregistrez la position exacte du convoyeur.
                  La position enregistrée reste fixe jusqu’à sa mise à jour.
                </p>
              </div>

              <div className="location-status">
                <span className="location-status-dot"></span>

                {savedLocation
                  ? 'Position enregistrée'
                  : 'Aucune position'}
              </div>
            </div>

            <div className="location-map-wrapper">
              {locationLoading ? (
                <div className="location-loading">
                  <div className="location-spinner"></div>

                  <span>
                    Chargement de la position...
                  </span>
                </div>
              ) : mapLocation ? (
                <MapContainer
                  center={[
                    mapLocation.latitude,
                    mapLocation.longitude,
                  ]}
                  zoom={17}
                  scrollWheelZoom={true}
                  className="location-map"
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <Marker
                    position={[
                      mapLocation.latitude,
                      mapLocation.longitude,
                    ]}
                  >
                    <Popup>
                      <strong>
                        {convoyeurNom ||
                          'Convoyeur'}
                      </strong>

                      <br />

                      Position GPS enregistrée
                    </Popup>
                  </Marker>
                </MapContainer>
              ) : (
                <div className="location-empty">
                  <div className="location-empty-icon">
                    <svg
                      viewBox="0 0 24 24"
                      width="32"
                      height="32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />

                      <circle
                        cx="12"
                        cy="9"
                        r="2.5"
                      />
                    </svg>
                  </div>

                  <h3>
                    Aucune position enregistrée
                  </h3>

                  <p>
                    Utilisez votre position actuelle
                    pour localiser ce convoyeur.
                  </p>
                </div>
              )}
            </div>

            <div className="location-actions">
              <button
                className="location-current-button"
                onClick={getCurrentLocation}
                disabled={gettingLocation}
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
                  <circle
                    cx="12"
                    cy="12"
                    r="3"
                  />

                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />

                  <circle
                    cx="12"
                    cy="12"
                    r="8"
                  />
                </svg>

                {gettingLocation
                  ? 'Localisation en cours...'
                  : 'Utiliser ma position actuelle'}
              </button>

              {currentLocation && (
                <button
                  className="location-save-button"
                  onClick={saveLocation}
                  disabled={savingLocation}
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
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />

                    <path d="M17 21v-8H7v8" />

                    <path d="M7 3v5h8" />
                  </svg>

                  {savingLocation
                    ? 'Enregistrement...'
                    : 'Enregistrer cette position'}
                </button>
              )}
            </div>

            {savedLocation &&
              !currentLocation && (
                <div className="saved-location-info">
                  <div className="saved-location-icon">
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
                      <path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />

                      <circle
                        cx="12"
                        cy="9"
                        r="2.5"
                      />
                    </svg>
                  </div>

                  <div>
                    <strong>
                      Position enregistrée
                    </strong>

                    <span>
                      Latitude :{' '}
                      {savedLocation.latitude.toFixed(6)}

                      {'  •  '}

                      Longitude :{' '}
                      {savedLocation.longitude.toFixed(6)}
                    </span>
                  </div>

                  <button
                    className="update-location-button"
                    onClick={getCurrentLocation}
                    disabled={gettingLocation}
                  >
                    {gettingLocation
                      ? 'Localisation...'
                      : 'Mettre à jour la position'}
                  </button>
                </div>
              )}

            {locationMessage && (
              <div className="location-success">
                <span>✓</span>

                {locationMessage}
              </div>
            )}

            {locationError && (
              <div className="location-error">
                <span>!</span>

                {locationError}
              </div>
            )}
          </section>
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

      <footer className="rm-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>

      <style>{`
        * { box-sizing: border-box; }

        .rm-page {
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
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
          mask-image: linear-gradient(
            to bottom,
            black 0%,
            black 40%,
            transparent 100%
          );
          -webkit-mask-image: linear-gradient(
            to bottom,
            black 0%,
            black 40%,
            transparent 100%
          );
        }

        .rm-header {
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

        .rm-content-aligner {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
        }

        .rm-main {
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

        .rm-label {
          color: #F26F21;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 3px;
          margin: 0 0 8px;
          padding-left: 44px;
          text-transform: uppercase;
        }

        .rm-title {
          color: #f4f4f4;
          font-size: 28px;
          font-weight: 800;
          margin: 0 0 8px;
          letter-spacing: -0.5px;
          padding-left: 44px;
        }

        .rm-subtitle {
          color: #5e6166;
          font-size: 13px;
          margin: 0 0 36px;
          padding-left: 44px;
        }

        /* ======================================================
           LOCATION
        ====================================================== */

        .location-section {
          margin: 0 44px 40px;
          padding: 24px;
          background: linear-gradient(
            145deg,
            rgba(23,25,29,0.94),
            rgba(14,16,19,0.94)
          );
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
        }

        .location-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 20px;
        }

        .location-label {
          color: #F26F21;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2.5px;
          margin: 0 0 7px;
          text-transform: uppercase;
        }

        .location-title {
          color: #f4f4f4;
          font-size: 19px;
          font-weight: 800;
          margin: 0 0 6px;
        }

        .location-description {
          color: #5e6166;
          font-size: 11px;
          margin: 0;
          line-height: 1.5;
        }

        .location-status {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 7px 10px;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 7px;
          color: #73757A;
          font-size: 9px;
          white-space: nowrap;
        }

        .location-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #F26F21;
          box-shadow: 0 0 8px rgba(242,111,33,0.5);
        }

        .location-map-wrapper {
          width: 100%;
          height: 350px;
          overflow: hidden;
          position: relative;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 8px;
          background: #111316;
        }

        .location-map {
          width: 100%;
          height: 100%;
        }

        .location-loading,
        .location-empty {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #5e6166;
        }

        .location-empty-icon {
          width: 62px;
          height: 62px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
          color: #F26F21;
          border: 1px solid rgba(242,111,33,0.25);
          background: rgba(242,111,33,0.05);
          border-radius: 50%;
        }

        .location-empty h3 {
          color: #a1a3a6;
          font-size: 14px;
          margin: 0 0 6px;
        }

        .location-empty p {
          color: #4e5155;
          font-size: 11px;
          margin: 0;
        }

        .location-spinner {
          width: 24px;
          height: 24px;
          margin-bottom: 10px;
          border: 2px solid rgba(255,255,255,0.08);
          border-top-color: #F26F21;
          border-radius: 50%;
          animation: rm-spin 0.8s linear infinite;
        }

        @keyframes rm-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .location-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }

        .location-current-button,
        .location-save-button {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 0 17px;
          border-radius: 7px;
          font-size: 11px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .location-current-button {
          border: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.025);
          color: #a1a3a6;
        }

        .location-current-button:hover:not(:disabled) {
          color: #F26F21;
          border-color: rgba(242,111,33,0.35);
          background: rgba(242,111,33,0.05);
        }

        .location-save-button {
          border: 1px solid rgba(242,111,33,0.35);
          background: rgba(242,111,33,0.1);
          color: #F26F21;
        }

        .location-save-button:hover:not(:disabled) {
          border-color: rgba(242,111,33,0.6);
          background: rgba(242,111,33,0.16);
        }

        .location-current-button:disabled,
        .location-save-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .saved-location-info {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-top: 14px;
          padding: 12px;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 7px;
          background: rgba(255,255,255,0.02);
        }

        .saved-location-icon {
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border: 1px solid rgba(242,111,33,0.25);
          background: rgba(242,111,33,0.06);
          border-radius: 7px;
        }

        .saved-location-info > div:nth-child(2) {
          display: flex;
          flex-direction: column;
          gap: 3px;
          flex: 1;
          min-width: 0;
        }

        .saved-location-info strong {
          color: #d5d5d5;
          font-size: 11px;
        }

        .saved-location-info span {
          color: #5e6166;
          font-size: 9px;
        }

        .update-location-button {
          border: 1px solid rgba(255,255,255,0.08);
          background: transparent;
          color: #85878b;
          padding: 8px 11px;
          border-radius: 6px;
          font-size: 9px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s ease;
        }

        .update-location-button:hover {
          color: #F26F21;
          border-color: rgba(242,111,33,0.3);
        }

        .location-success,
        .location-error {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 12px;
          padding: 10px 12px;
          border-radius: 6px;
          font-size: 10px;
          line-height: 1.4;
        }

        .location-success {
          color: #9bb89b;
          background: rgba(70,150,70,0.06);
          border: 1px solid rgba(70,150,70,0.15);
        }

        .location-success span {
          color: #7fb07f;
          font-weight: 800;
        }

        .location-error {
          color: #d29b9b;
          background: rgba(190,60,60,0.06);
          border: 1px solid rgba(190,60,60,0.15);
        }

        .location-error span {
          width: 17px;
          height: 17px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border: 1px solid rgba(190,60,60,0.4);
          border-radius: 50%;
          color: #d29b9b;
          font-weight: 800;
        }

        /* ======================================================
           RAPPORTS
        ====================================================== */

        .rm-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: 20px;
          padding-left: 44px;
          margin-bottom: 40px;
        }

        .rm-card {
          position: relative;
          flex: 0 1 280px;
          padding: 26px 24px;
          background: linear-gradient(
            145deg,
            rgba(23,25,29,0.9),
            rgba(14,16,19,0.9)
          );
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .rm-card:hover {
          border-color: rgba(242,111,33,0.4);
          transform: translateY(-3px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.35);
        }

        .rm-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }

        .rm-icon {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border: 1px solid rgba(242,111,33,0.28);
          background: rgba(242,111,33,0.06);
          border-radius: 8px;
        }

        .rm-card h3 {
          margin: 0 0 6px;
          color: #f4f4f4;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.3px;
        }

        .rm-card-desc {
          margin: 0;
          color: #5e6166;
          font-size: 11px;
          line-height: 1.5;
        }

        .rm-arrow {
          color: #45484d;
          font-size: 16px;
          transition: all 0.2s ease;
        }

        .rm-card:hover .rm-arrow {
          color: #F26F21;
          transform: translateX(3px);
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

        .rm-footer {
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
          .rm-header {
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

          .rm-main {
            padding: 32px 20px 120px;
          }

          .back-link,
          .rm-label,
          .rm-title,
          .rm-subtitle,
          .rm-grid {
            padding-left: 0;
          }

          .rm-title {
            font-size: 22px;
          }

          .location-section {
            margin: 0 0 32px;
            padding: 18px;
          }

          .location-header {
            flex-direction: column;
          }

          .location-status {
            align-self: flex-start;
          }

          .location-map-wrapper {
            height: 300px;
          }

          .location-actions {
            flex-direction: column;
          }

          .location-current-button,
          .location-save-button {
            width: 100%;
          }

          .saved-location-info {
            align-items: flex-start;
            flex-wrap: wrap;
          }

          .update-location-button {
            width: 100%;
            margin-left: 45px;
          }

          .rm-card {
            flex: 1 1 100%;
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

export default ReportsMenu;