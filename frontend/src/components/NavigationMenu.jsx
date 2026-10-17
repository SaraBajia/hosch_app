import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
function NavigationMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  // ------------------------------------------------------------
  // إخفاء القائمة في صفحات تسجيل الدخول
  // ------------------------------------------------------------
  const publicPages = [
    '/',
    '/login',
    '/register',
    '/forgot-password',
  ];
  const isPublicPage =
    publicPages.includes(location.pathname) ||
    location.pathname.startsWith('/reset-password/');
  // ------------------------------------------------------------
  // استخراج siteId من الرابط الحالي
  //
  // مثال:
  // /sites/3/blocks
  // /sites/3/convoyeurs
  //
  // siteId = 3
  // ------------------------------------------------------------
  const siteIdMatch = location.pathname.match(/^\/sites\/([^/]+)/);
  const siteId = siteIdMatch
    ? siteIdMatch[1]
    : null;
  // ------------------------------------------------------------
  // تذكّر آخر site تم فتحه
  // (لاستعماله عند الضغط على Blocks / Convoyeurs من صفحة Sites)
  // ------------------------------------------------------------
  useEffect(() => {
    if (siteId) {
      try {
        localStorage.setItem('lastSiteId', siteId);
      } catch (error) {
        // localStorage غير متاح
      }
    }
  }, [siteId]);
  // ------------------------------------------------------------
  // إغلاق القائمة عند تغيير الصفحة
  // ------------------------------------------------------------
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);
  // ------------------------------------------------------------
  // إغلاق القائمة عند الضغط على Escape
  // ------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
  // ------------------------------------------------------------
  // NAVIGATION
  // ------------------------------------------------------------
  const goTo = (path) => {
    setIsOpen(false);
    navigate(path);
  };
  // ------------------------------------------------------------
  // إذا كانت الصفحة public لا نظهر القائمة
  // ------------------------------------------------------------
  if (isPublicPage) {
    return null;
  }
  // ------------------------------------------------------------
  // Vérifier la page actuelle
  // ------------------------------------------------------------
  // ------------------------------------------------------------
  // UTILISATEUR CONNECTÉ
  // ------------------------------------------------------------
  let currentUser = {};
  try {
    currentUser = JSON.parse(
      localStorage.getItem('user') || '{}'
    ) || {};
  } catch (error) {
    currentUser = {};
  }
  const userName =
    currentUser.nom ||
    currentUser.name ||
    'Utilisateur';
  const userRoleLabel =
    currentUser.role === 'admin'
      ? 'Administrateur'
      : 'Technicien';
  const isSitesPage =
    location.pathname === '/dashboard';
  const isDocumentsPage =
    location.pathname.startsWith('/documents');
  const isBlocksPage =
    location.pathname.includes('/blocks') ||
    location.pathname.includes('/node');
  const isConvoyeursPage =
    location.pathname.includes('/convoyeurs');
  // ------------------------------------------------------------
  // SITE CIBLE
  // - site de l'URL actuelle
  // - sinon dernier site ouvert
  // ------------------------------------------------------------
  const getTargetSiteId = () => {
    if (siteId) {
      return siteId;
    }
    try {
      return localStorage.getItem('lastSiteId');
    } catch (error) {
      return null;
    }
  };
  // ------------------------------------------------------------
  // NAVIGATION VERS LES BLOCKS
  // ------------------------------------------------------------
  const goToBlocks = () => {
    const targetSiteId = getTargetSiteId();
    if (targetSiteId) {
      goTo(`/sites/${targetSiteId}/blocks`);
      return;
    }
    // Si aucun site n'est sélectionné
    goTo('/dashboard');
  };
  // ------------------------------------------------------------
  // NAVIGATION VERS LES CONVOYEURS
  // ------------------------------------------------------------
  const goToConvoyeurs = () => {
    const targetSiteId = getTargetSiteId();
    if (targetSiteId) {
      goTo(`/sites/${targetSiteId}/convoyeurs`);
      return;
    }
    // Si aucun site n'est sélectionné
    goTo('/dashboard');
  };
  return (
    <>
      {/* ======================================================
          BOUTON MENU
          (visible seulement quand le menu est fermé)
      ====================================================== */}
      {!isOpen && (
        <button
          className="global-menu-button"
          onClick={() => setIsOpen(true)}
          title="Menu de navigation"
          aria-label="Ouvrir le menu"
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
          </svg>
        </button>
      )}
      {/* ======================================================
          OVERLAY
      ====================================================== */}
      {isOpen && (
        <div
          className="navigation-overlay"
          onClick={() => setIsOpen(false)}
        ></div>
      )}
      {/* ======================================================
          SIDEBAR
      ====================================================== */}
      <aside
        className={`navigation-sidebar ${
          isOpen ? 'navigation-sidebar-open' : ''
        }`}
      >
        {/* ====================================================
            HEADER SIDEBAR
        ==================================================== */}
        <div className="navigation-header">
          <div className="navigation-brand">
            <div className="navigation-brand-line"></div>
            <span>HOSCH</span>
          </div>
          <button
            className="navigation-close"
            onClick={() => setIsOpen(false)}
            title="Fermer"
            aria-label="Fermer le menu"
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </svg>
          </button>
        </div>
        {/* ====================================================
            UTILISATEUR CONNECTÉ
        ==================================================== */}
        <div className="navigation-user">
          <div className="navigation-user-avatar">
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
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5" />
            </svg>
          </div>
          <div className="navigation-user-details">
            <span className="navigation-user-name">
              {userName}
            </span>
            <span className="navigation-user-role">
              {userRoleLabel}
            </span>
          </div>
        </div>
        {/* ====================================================
            MENU
        ==================================================== */}
        <nav className="navigation-list">
          {/* ==================================================
              SITES
          ================================================== */}
          <button
            className={`navigation-item ${
              isSitesPage
                ? 'navigation-item-active'
                : ''
            }`}
            onClick={() => goTo('/dashboard')}
          >
            <span className="navigation-icon">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 10.5L12 3l9 7.5" />
                <path d="M5 9.5V21h14V9.5" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            <span className="navigation-label">
              Sites
            </span>
            <span className="navigation-arrow">
              →
            </span>
          </button>
          {/* ==================================================
              BLOCKS
          ================================================== */}
          <button
            className={`navigation-item ${
              isBlocksPage
                ? 'navigation-item-active'
                : ''
            }`}
            onClick={goToBlocks}
          >
            <span className="navigation-icon">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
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
            </span>
            <span className="navigation-label">
              Blocks
            </span>
            <span className="navigation-arrow">
              →
            </span>
          </button>
          {/* ==================================================
              CONVOYEURS
          ================================================== */}
          <button
            className={`navigation-item ${
              isConvoyeursPage
                ? 'navigation-item-active'
                : ''
            }`}
            onClick={goToConvoyeurs}
          >
            <span className="navigation-icon">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect
                  x="3"
                  y="7"
                  width="18"
                  height="10"
                  rx="2"
                />
                <path d="M6 17v2" />
                <path d="M18 17v2" />
                <path d="M7 11h10" />
                <path d="M7 14h10" />
              </svg>
            </span>
            <span className="navigation-label">
              Convoyeurs
            </span>
            <span className="navigation-arrow">
              →
            </span>
          </button>
          {/* ==================================================
              DOCUMENTS
          ================================================== */}
          <button
            className={`navigation-item ${
              isDocumentsPage
                ? 'navigation-item-active'
                : ''
            }`}
            onClick={() => goTo('/documents')}
          >
            <span className="navigation-icon">
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 3h8l4 4v14H6z" />
                <path d="M14 3v5h5" />
                <path d="M9 13h6" />
                <path d="M9 17h6" />
              </svg>
            </span>
            <span className="navigation-label">
              Documents
            </span>
            <span className="navigation-arrow">
              →
            </span>
          </button>
        </nav>
        {/* ====================================================
            FOOTER SIDEBAR
        ==================================================== */}
        <div className="navigation-footer">
          <div className="navigation-footer-line"></div>
          <span>HOSCH MAROC S.A.R.L.</span>
        </div>
      </aside>
      {/* ======================================================
          STYLES
      ====================================================== */}
      <style>{`
        /* ======================================================
           BOUTON MENU GLOBAL
           ====================================================== */
        .global-menu-button {
          position: fixed;
          top: 29px;
          left: 10px;
          z-index: 2000;
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          border:
            1px solid rgba(255,255,255,0.1);
          border-radius: 8px;
          background:
            rgba(7,8,10,0.92);
          color: #85878b;
          cursor: pointer;
          transition:
            all 0.2s ease;
          transform: translateZ(0);
          user-select: none;
          touch-action: manipulation;
          backdrop-filter: blur(10px);
        }
        .global-menu-button:hover {
          color: #F26F21;
          border-color:
            rgba(242,111,33,0.35);
          background:
            rgba(242,111,33,0.06);
        }
        /* ======================================================
           OVERLAY
           ====================================================== */
        .navigation-overlay {
          position: fixed;
          inset: 0;
          z-index: 1998;
          background:
            rgba(0,0,0,0.45);
          backdrop-filter: blur(2px);
        }
        /* ======================================================
           SIDEBAR
           ====================================================== */
        .navigation-sidebar {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: 280px;
          z-index: 1999;
          display: flex;
          flex-direction: column;
          background:
            linear-gradient(
              145deg,
              rgba(18,20,24,0.99),
              rgba(10,12,15,0.99)
            );
          border-right:
            1px solid rgba(255,255,255,0.08);
          box-shadow:
            20px 0 60px
            rgba(0,0,0,0.35);
          transform:
            translateX(-100%);
          transition:
            transform 0.25s ease;
          overflow-y: auto;
        }
        .navigation-sidebar-open {
          transform:
            translateX(0);
        }
        /* ======================================================
           HEADER SIDEBAR
           ====================================================== */
        .navigation-header {
          height: 96px;
          padding:
            0 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom:
            1px solid rgba(255,255,255,0.07);
        }
        .navigation-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #f1f1f1;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 3px;
        }
        .navigation-brand-line {
          width: 25px;
          height: 1px;
          background:
            #F26F21;
        }
        /* ======================================================
           BOUTON FERMER
           ====================================================== */
        .navigation-close {
          width: 34px;
          height: 34px;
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
        .navigation-close:hover {
          color: #F26F21;
          border-color:
            rgba(242,111,33,0.3);
          background:
            rgba(242,111,33,0.05);
        }
        /* ======================================================
           UTILISATEUR CONNECTÉ
           ====================================================== */
        .navigation-user {
          display: flex;
          align-items: center;
          gap: 12px;
          margin:
            18px 14px 0;
          padding:
            12px 14px;
          border:
            1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          background:
            rgba(23,25,29,0.9);
        }
        .navigation-user-avatar {
          width: 38px;
          height: 38px;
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
        .navigation-user-details {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .navigation-user-name {
          color: #f1f1f1;
          font-size: 12px;
          font-weight: 700;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .navigation-user-role {
          color: #F26F21;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
        }
        /* ======================================================
           LISTE DU MENU
           ====================================================== */
        .navigation-list {
          flex: 1;
          padding:
            22px 14px;
        }
        .navigation-item {
          width: 100%;
          min-height: 50px;
          display: flex;
          align-items: center;
          gap: 13px;
          padding:
            0 13px;
          margin-bottom: 6px;
          border:
            1px solid transparent;
          border-radius: 8px;
          background: transparent;
          color: #85878b;
          cursor: pointer;
          text-align: left;
          transition:
            all 0.2s ease;
        }
        .navigation-item:hover {
          color: #F1F1F1;
          border-color:
            rgba(242,111,33,0.18);
          background:
            rgba(242,111,33,0.05);
        }
        .navigation-item-active {
          color: #F26F21;
          border-color:
            rgba(242,111,33,0.18);
          background:
            rgba(242,111,33,0.07);
        }
        .navigation-icon {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .navigation-label {
          flex: 1;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.3px;
        }
        .navigation-arrow {
          color: #55585d;
          font-size: 14px;
          transition:
            all 0.2s ease;
        }
        .navigation-item:hover .navigation-arrow,
        .navigation-item-active .navigation-arrow {
          color: #F26F21;
          transform:
            translateX(2px);
        }
        /* ======================================================
           FOOTER
           ====================================================== */
        .navigation-footer {
          padding:
            20px 22px 24px;
          display: flex;
          align-items: center;
          gap: 9px;
          color: #414348;
          font-size: 8px;
          font-weight: 600;
          letter-spacing: 1px;
        }
        .navigation-footer-line {
          width: 18px;
          height: 1px;
          background:
            #F26F21;
          opacity: 0.7;
        }
        /* ======================================================
           RESPONSIVE
           ====================================================== */
        @media (max-width: 700px) {
          .global-menu-button {
            top: 22px;
            left: 4px;
            width: 30px;
            height: 30px;
          }
          .navigation-sidebar {
            width: 280px;
          }
          /* Décaler le logo pour qu'il soit à côté du bouton menu
             (et non en dessous) sur mobile */
          .sites-header,
          .ex-header,
          .documents-header,
          .nm-header,
          .rm-header,
          .rf-header,
          .ar-header {
            padding-left: 44px !important;
          }
        }
      `}</style>
    </>
  );
}
export default NavigationMenu;