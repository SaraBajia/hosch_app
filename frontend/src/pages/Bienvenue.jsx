import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.jpeg';
function Bienvenue() {
  const navigate = useNavigate();
  return (
    <div className="bv-page">
      <style>{`
        * {
          box-sizing: border-box;
        }
        @keyframes fadeDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(25px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeScale {
          from {
            opacity: 0;
            transform: scale(0.92);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes glow {
          0%, 100% {
            box-shadow: 0 0 0 rgba(242,111,33,0);
          }
          50% {
            box-shadow:
              0 0 45px rgba(242,111,33,0.18);
          }
        }
        @keyframes lineMove {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        .bv-page {
          min-height: 100vh;
          background:
            radial-gradient(
              circle at 50% 45%,
              rgba(242,111,33,0.07),
              transparent 38%
            ),
            #090A0C;
          color: white;
          font-family:
            'Segoe UI',
            Arial,
            sans-serif;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .bv-page::before {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(
              rgba(255,255,255,0.022) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255,255,255,0.022) 1px,
              transparent 1px
            );
          background-size: 55px 55px;
          pointer-events: none;
        }
        .bv-page::after {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 2px;
          background:
            linear-gradient(
              90deg,
              transparent,
              #F26F21,
              transparent
            );
          animation:
            lineMove 4s linear infinite;
        }
        .bv-header {
          position: relative;
          z-index: 5;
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
          animation:
            fadeDown 0.7s ease forwards;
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
        .bv-main {
          position: relative;
          z-index: 2;
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 50px 25px;
        }
        .bv-content {
          width: 100%;
          max-width: 900px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .bv-label {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #F26F21;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 4px;
          margin-bottom: 25px;
          animation:
            fadeUp
            0.7s ease 0.15s
            both;
        }
        .bv-label-line {
          width: 38px;
          height: 1px;
          background: #F26F21;
        }
        .bv-title {
          margin: 0;
          color: #F5F5F5;
          font-size:
            clamp(38px, 6vw, 72px);
          line-height: 1.05;
          font-weight: 800;
          letter-spacing: -2px;
          animation:
            fadeUp
            0.8s ease 0.3s
            both;
        }
        .bv-title span {
          display: block;
          color: #F26F21;
          margin-top: 5px;
        }
        .bv-separator {
          width: 70px;
          height: 2px;
          background: #F26F21;
          margin: 28px 0;
          animation:
            fadeScale
            0.6s ease 0.45s
            both;
        }
        .bv-description {
          max-width: 600px;
          margin: 0;
          color: #85878C;
          font-size: 14px;
          line-height: 1.8;
          animation:
            fadeUp
            0.7s ease 0.5s
            both;
        }
        .bv-description strong {
          color: #D1D1D3;
          font-weight: 600;
        }
        .bv-button {
          margin-top: 38px;
          position: relative;
          width: 245px;
          padding: 17px 28px;
          border: none;
          background: #F26F21;
          color: #111214;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          text-align: center;
          cursor: pointer;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          animation:
            fadeUp
            0.7s ease 0.65s
            both,
            glow
            3s ease-in-out 1.5s
            infinite;
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease;
        }
        .bv-button::before {
          content: "";
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background:
            rgba(255,255,255,0.22);
          transition:
            left 0.35s ease;
        }
        .bv-button:hover {
          transform:
            translateY(-3px);
          box-shadow:
            0 15px 40px
            rgba(242,111,33,0.28);
        }
        .bv-button:hover::before {
          left: 100%;
        }
        .bv-footer {
          position: relative;
          z-index: 5;
          min-height: 65px;
          padding: 0 6%;
          border-top:
            1px solid
            rgba(255,255,255,0.06);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #45474C;
          font-size: 9px;
          letter-spacing: 1.8px;
          animation:
            fadeUp
            0.7s ease 0.9s
            both;
        }
        @media (max-width: 700px) {
          .bv-header {
            height: 82px;
            padding: 0 22px;
          }
          .hosch-logo {
            width: 102px;
            max-height: 50px;
          }
          .header-title {
            display: none;
          }
          .bv-main {
            padding:
              40px 20px;
          }
          .bv-title {
            font-size: 38px;
            letter-spacing: -1px;
          }
          .bv-description {
            font-size: 13px;
          }
          .bv-button {
            width: 100%;
            max-width: 245px;
          }
          .bv-footer {
            min-height: 58px;
            padding: 15px;
            text-align: center;
            line-height: 1.6;
          }
        }
      `}</style>
      <header className="bv-header">
        <div className="brand-area">
          <img
            src={logo}
            alt="HOSCH Maroc"
            className="hosch-logo"
          />
        </div>
        <div className="header-title">
          <div className="header-title-line"></div>
          SYSTÈME DE GESTION
        </div>
      </header>
      <main className="bv-main">
        <section className="bv-content">
          <div className="bv-label">
            <div className="bv-label-line"></div>
            HOSCH MAROC
            <div className="bv-label-line"></div>
          </div>
          <h1 className="bv-title">
            GESTION
            <span>
              DES TRAVAUX
            </span>
          </h1>
          <div className="bv-separator"></div>
          <p className="bv-description">
            Une solution moderne pour assurer le
            <strong>
              {' '}suivi, la gestion et le contrôle{' '}
            </strong>
            des travaux et des opérations.
          </p>
          <button
            className="bv-button"
            onClick={() => navigate('/login')}
          >
            BIENVENUE
          </button>
        </section>
      </main>
      <footer className="bv-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>
    </div>
  );
}
export default Bienvenue;