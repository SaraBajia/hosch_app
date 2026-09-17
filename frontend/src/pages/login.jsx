import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import logo from '../assets/logo.jpeg';
function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
        <circle cx="12" cy="12" r="2.8" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3.2 3.7" />
      <path d="M6.2 6.8C3.7 8.6 2 12 2 12s3.5 6 10 6c1.5 0 2.8-.3 4-.8" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}
function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // Suggestions d'emails venant de la base de données
  const [emailSuggestions, setEmailSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  // Permet de savoir si l'utilisateur vient de sélectionner
  // un email dans la liste afin de ne pas la rouvrir
  // automatiquement après setEmail().
  const emailSelectedRef = useRef(false);
  const emailRef = useRef(null);
  // ==========================================================
  // Recherche des emails dans la base de données
  // Exemple :
  // "s"  -> tous les emails commençant par s
  // "sa" -> tous les emails commençant par sa
  // "sar" -> tous les emails commençant par sar
  // ==========================================================
  useEffect(() => {
    const prefix = email.trim();
    if (!prefix) {
      setEmailSuggestions([]);
      setShowSuggestions(false);
      emailSelectedRef.current = false;
      return;
    }
    // Si l'email vient d'être sélectionné dans la liste,
    // on ne relance pas l'affichage des suggestions.
    if (emailSelectedRef.current) {
      emailSelectedRef.current = false;
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/api/auth/email-suggestions?prefix=${encodeURIComponent(prefix)}`
        );
        const emails = res.data.emails || [];
        setEmailSuggestions(emails);
        setShowSuggestions(emails.length > 0);
      } catch (err) {
        console.error('Erreur suggestions emails :', err);
        setEmailSuggestions([]);
        setShowSuggestions(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [email]);
  // ==========================================================
  // Fermer les suggestions lorsqu'on clique en dehors
  // ==========================================================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        emailRef.current &&
        !emailRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener(
      'mousedown',
      handleClickOutside
    );
    return () => {
      document.removeEventListener(
        'mousedown',
        handleClickOutside
      );
    };
  }, []);
  // ==========================================================
  // Sélection d'un email proposé
  // ==========================================================
  const handleSelectEmail = (selectedEmail) => {
    // Indiquer que l'email vient d'une sélection
    emailSelectedRef.current = true;
    // Mettre l'email sélectionné dans le champ
    setEmail(selectedEmail);
    // Fermer immédiatement la liste
    setShowSuggestions(false);
    // Vider la liste afin qu'elle ne reste pas affichée
    setEmailSuggestions([]);
  };
  // ==========================================================
  // CONNEXION
  // ==========================================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        'http://localhost:5000/api/auth/login',
        {
          email,
          password,
        }
      );
      localStorage.setItem(
        'token',
        res.data.token
      );
      localStorage.setItem(
        'user',
        JSON.stringify(res.data.user)
      );
      navigate('/dashboard');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Erreur de connexion. Réessayez.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };
  // ==========================================================
  // MOT DE PASSE OUBLIÉ
  // ==========================================================
  const handleForgotPassword = () => {
    navigate('/forgot-password');
  };
  return (
    <div className="login-page">
      <div className="background-grid"></div>
      <header className="login-header">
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
      <main className="login-main">
        <section className="login-card">
          <div className="card-top-line"></div>
          <div className="card-header">
            <div className="card-icon">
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
                  y="10"
                  width="16"
                  height="10"
                  rx="2"
                />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                <circle
                  cx="12"
                  cy="15"
                  r="1"
                />
              </svg>
            </div>
            <div>
              <h1>CONNEXION</h1>
              <p>
                Accédez à votre espace sécurisé
              </p>
            </div>
          </div>
          {error && (
            <div className="error-message">
              <span>!</span>
              {error}
            </div>
          )}
          <form
            onSubmit={handleSubmit}
            autoComplete="off"
          >
            {/* ==================================================
                EMAIL
            ================================================== */}
            <div className="form-group">
              <label htmlFor="email">
                ADRESSE E-MAIL
              </label>
              <div
                className="input-wrapper email-autocomplete"
                ref={emailRef}
              >
                <span className="input-icon">
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="2"
                    />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    emailSelectedRef.current = false;
                    setEmail(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => {
                    if (
                      emailSuggestions.length > 0 &&
                      !emailSelectedRef.current
                    ) {
                      setShowSuggestions(true);
                    }
                  }}
                  placeholder="exemple@hosch.ma"
                  autoComplete="off"
                />
                {/* ==================================================
                    LISTE DES EMAILS DEPUIS LA BASE DE DONNÉES
                ================================================== */}
                {showSuggestions &&
                  emailSuggestions.length > 0 && (
                    <div className="email-suggestions">
                      {emailSuggestions.map(
                        (suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            className="email-suggestion"
                            onClick={() =>
                              handleSelectEmail(
                                suggestion
                              )
                            }
                          >
                            <span className="suggestion-icon">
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
                                <rect
                                  x="3"
                                  y="5"
                                  width="18"
                                  height="14"
                                  rx="2"
                                />
                                <path d="m3 7 9 6 9-6" />
                              </svg>
                            </span>
                            <span className="suggestion-email">
                              {suggestion}
                            </span>
                          </button>
                        )
                      )}
                    </div>
                  )}
              </div>
            </div>
            {/* ==================================================
                MOT DE PASSE
            ================================================== */}
            <div className="form-group">
              <label htmlFor="password">
                MOT DE PASSE
              </label>
              <div className="input-wrapper password-wrapper">
                <span className="input-icon">
                  <svg
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect
                      x="4"
                      y="10"
                      width="16"
                      height="10"
                      rx="2"
                    />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>
                <input
                  id="password"
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(
                      e.target.value
                    )
                  }
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword(
                      (prev) => !prev
                    )
                  }
                  aria-label={
                    showPassword
                      ? 'Masquer le mot de passe'
                      : 'Afficher le mot de passe'
                  }
                >
                  <EyeIcon
                    visible={showPassword}
                  />
                </button>
              </div>
            </div>
            {/* ==================================================
                MOT DE PASSE OUBLIÉ
            ================================================== */}
            <div className="forgot-row">
              <button
                type="button"
                className="forgot-password"
                onClick={handleForgotPassword}
              >
                Mot de passe oublié ?
              </button>
            </div>
            {/* ==================================================
                BOUTON CONNEXION
            ================================================== */}
            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              <span>
                {loading
                  ? 'CONNEXION...'
                  : 'SE CONNECTER'}
              </span>
            </button>
          </form>
          {/* ==================================================
              INSCRIPTION
          ================================================== */}
          <div className="register-section">
            <span>
              Vous n'avez pas encore de compte ?
            </span>
            <button
              type="button"
              onClick={() =>
                navigate('/register')
              }
            >
              Créer un compte
            </button>
          </div>
          {/* ==================================================
              SÉCURITÉ
          ================================================== */}
          <div className="security-line">
            <span className="security-dot"></span>
            ACCÈS SÉCURISÉ — HOSCH MAROC
          </div>
        </section>
      </main>
      <footer className="login-footer">
        HOSCH MAROC S.A.R.L. — MOHAMMEDIA
      </footer>
      <style>{`
        * {
          box-sizing: border-box;
        }
        .login-page {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(
              circle at 50% 45%,
              rgba(242,111,33,0.055),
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
          opacity: 0.55;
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
              black 70%,
              transparent 100%
            );
          -webkit-mask-image:
            linear-gradient(
              to bottom,
              black 0%,
              black 70%,
              transparent 100%
            );
        }
        .login-header {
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
        .login-main {
          position: relative;
          z-index: 1;
          min-height:
            calc(100vh - 146px);
          display: flex;
          justify-content: center;
          align-items: flex-start;
          padding:
            42px 20px 70px;
        }
        .login-card {
          position: relative;
          width: 100%;
          max-width: 440px;
          padding:
            31px 34px 26px;
          background:
            linear-gradient(
              145deg,
              rgba(23,25,29,0.97),
              rgba(14,16,19,0.97)
            );
          border:
            1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          box-shadow:
            0 28px 80px rgba(0,0,0,0.48),
            0 0 0 1px rgba(255,255,255,0.015);
          animation:
            cardAppear 0.45s ease-out;
        }
        @keyframes cardAppear {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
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
        .card-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 26px;
        }
        .card-icon {
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #F26F21;
          border:
            1px solid rgba(242,111,33,0.28);
          background:
            rgba(242,111,33,0.055);
          border-radius: 8px;
        }
        .card-header h1 {
          margin: 0 0 4px;
          color: #f4f4f4;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 1.6px;
        }
        .card-header p {
          margin: 0;
          color: #85878b;
          font-size: 12px;
        }
        .error-message {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 18px;
          padding: 10px 12px;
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
        .form-group {
          margin-bottom: 19px;
        }
        .form-group label {
          display: block;
          margin-bottom: 8px;
          color: #a8a9ac;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.2px;
        }
        .input-wrapper {
          position: relative;
          width: 100%;
        }
        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform:
            translateY(-50%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #65676b;
          pointer-events: none;
          transition:
            color 0.2s ease;
          z-index: 2;
        }
        .input-wrapper:focus-within
        .input-icon {
          color: #F26F21;
        }
        .input-wrapper input {
          width: 100%;
          height: 46px;
          padding:
            0 14px 0 43px;
          border:
            1px solid #292c31;
          border-radius: 6px;
          outline: none;
          background: #101216;
          color: #ededed;
          font-size: 13px;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }
        .input-wrapper input::placeholder {
          color: #51545a;
        }
        .input-wrapper input:hover {
          border-color: #383b41;
        }
        .input-wrapper input:focus {
          border-color:
            rgba(242,111,33,0.7);
          background: #111318;
          box-shadow:
            0 0 0 3px
            rgba(242,111,33,0.07);
        }
        /* ==================================================
           EMAIL AUTOCOMPLETE
        ================================================== */
        .email-autocomplete {
          position: relative;
          z-index: 20;
        }
        .email-suggestions {
          position: absolute;
          top: calc(100% + 5px);
          left: 0;
          right: 0;
          z-index: 100;
          max-height: 220px;
          overflow-y: auto;
          padding: 5px;
          background: #15171b;
          border:
            1px solid #292c31;
          border-radius: 6px;
          box-shadow:
            0 14px 35px rgba(0,0,0,0.45);
        }
        .email-suggestion {
          width: 100%;
          min-height: 40px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 10px;
          border: none;
          border-radius: 5px;
          background: transparent;
          color: #d8d8d8;
          font-family: inherit;
          font-size: 12px;
          text-align: left;
          cursor: pointer;
          transition:
            background 0.15s ease,
            color 0.15s ease;
        }
        .email-suggestion:hover {
          background:
            rgba(242,111,33,0.10);
          color: #F26F21;
        }
        .suggestion-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          color: #777a7f;
          flex-shrink: 0;
        }
        .email-suggestion:hover
        .suggestion-icon {
          color: #F26F21;
        }
        .suggestion-email {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .password-wrapper input {
          padding-right: 48px;
        }
        .password-toggle {
          position: absolute;
          right: 8px;
          top: 50%;
          transform:
            translateY(-50%);
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: #77787C;
          cursor: pointer;
          transition:
            color 0.2s ease,
            background 0.2s ease;
        }
        .password-toggle:hover {
          color: #F26F21;
          background:
            rgba(242,111,33,0.06);
        }
        .password-toggle:focus-visible {
          outline:
            1px solid
            rgba(242,111,33,0.7);
          outline-offset: 1px;
        }
        .password-toggle svg {
          display: block;
        }
        .forgot-row {
          display: flex;
          justify-content: flex-end;
          margin-top: -5px;
          margin-bottom: 21px;
        }
        .forgot-password {
          padding: 0;
          border: none;
          background: transparent;
          color: #85878b;
          font-size: 11px;
          cursor: pointer;
          transition:
            color 0.2s ease;
        }
        .forgot-password:hover {
          color: #F26F21;
        }
        .login-button {
          width: 100%;
          height: 47px;
          display: flex;
          align-items: center;
          justify-content: center;
          border:
            1px solid #F26F21;
          border-radius: 6px;
          background: #F26F21;
          color: #111;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.3px;
          cursor: pointer;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }
        .login-button:hover:not(:disabled) {
          background: #ff7b2e;
          box-shadow:
            0 8px 24px
            rgba(242,111,33,0.18);
          transform:
            translateY(-1px);
        }
        .login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .login-button:active {
          transform:
            translateY(0);
        }
        .register-section {
          margin-top: 22px;
          padding-top: 19px;
          border-top:
            1px solid
            rgba(255,255,255,0.06);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          flex-wrap: wrap;
          color: #77797d;
          font-size: 11px;
          text-align: center;
        }
        .register-section button {
          padding: 0;
          border: none;
          background: transparent;
          color: #F26F21;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition:
            color 0.2s ease;
        }
        .register-section button:hover {
          color: #ff914f;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .security-line {
          margin-top: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          color: #55585d;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 1.1px;
        }
        .security-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #F26F21;
          box-shadow:
            0 0 7px
            rgba(242,111,33,0.5);
        }
        .login-footer {
          position: absolute;
          z-index: 2;
          bottom: 17px;
          left: 0;
          right: 0;
          text-align: center;
          color: #414348;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 1px;
        }
        @media (max-width: 700px) {
          .login-header {
            height: 82px;
            padding:
              0 22px;
          }
          .hosch-logo {
            width: 102px;
            max-height: 50px;
          }
          .header-title {
            display: none;
          }
          .login-main {
            min-height:
              calc(100vh - 132px);
            padding:
              28px 16px 65px;
          }
          .login-card {
            padding:
              27px 23px 23px;
          }
          .card-header h1 {
            font-size: 18px;
          }
          .card-header p {
            font-size: 11px;
          }
          .login-footer {
            font-size: 8px;
            bottom: 12px;
          }
        }
        @media (max-width: 430px) {
          .login-header {
            padding:
              0 16px;
          }
          .hosch-logo {
            width: 88px;
          }
          .login-main {
            padding-top: 22px;
          }
          .login-card {
            padding:
              25px 19px 21px;
          }
          .card-header {
            margin-bottom: 23px;
          }
          .card-icon {
            width: 39px;
            height: 39px;
          }
        }
      `}</style>
    </div>
  );
}
export default Login;