import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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

function ResetPassword() {
  const navigate = useNavigate();
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  /* Password validation — identique à Register.jsx */
  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const passwordValid =
    passwordRules.length &&
    passwordRules.uppercase &&
    passwordRules.lowercase &&
    passwordRules.number &&
    passwordRules.special;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    if (!passwordValid) {
      setError('Le mot de passe ne respecte pas les exigences de sécurité.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`http://localhost:5000/api/auth/reset-password/${token}`, { password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Lien invalide ou expiré.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rp-page">
      <div className="background-grid"></div>
      <header className="rp-header">
        <div className="brand-area">
          <img src={logo} alt="HOSCH Maroc" className="hosch-logo" />
        </div>
        <div className="header-title">
          <div className="header-title-line"></div>
          SYSTÈME DE GESTION
        </div>
      </header>

      <main className="rp-main">
        <section className="rp-card">
          <div className="card-top-line"></div>
          <div className="card-header">
            <div className="card-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="10" width="16" height="10" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
            </div>
            <div>
              <h1>NOUVEAU MOT DE PASSE</h1>
              <p>Choisissez un mot de passe sécurisé</p>
            </div>
          </div>

          {error && <div className="error-message"><span>!</span>{error}</div>}
          {success && (
            <div className="success-message">
              <span>✓</span>
              Mot de passe réinitialisé. Redirection vers la connexion...
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit}>
              <div className="form-group password-group">
                <label htmlFor="password">NOUVEAU MOT DE PASSE</label>
                <div className="input-wrapper password-wrapper">
                  <span className="input-icon">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="10" width="16" height="10" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
                {/* Password rules — identique à Register.jsx */}
                <div className="password-rules">
                  <span className={passwordRules.length ? 'valid' : ''}>8 caractères</span>
                  <span className="separator">•</span>
                  <span className={passwordRules.uppercase ? 'valid' : ''}>Majuscule</span>
                  <span className="separator">•</span>
                  <span className={passwordRules.lowercase ? 'valid' : ''}>Minuscule</span>
                  <span className="separator">•</span>
                  <span className={passwordRules.number ? 'valid' : ''}>Chiffre</span>
                  <span className="separator">•</span>
                  <span className={passwordRules.special ? 'valid' : ''}>Caractère spécial</span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">CONFIRMER LE MOT DE PASSE</label>
                <div className="input-wrapper password-wrapper">
                  <span className="input-icon">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="10" width="16" height="10" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    <EyeIcon visible={showConfirmPassword} />
                  </button>
                </div>
              </div>

              <button type="submit" className="rp-button" disabled={loading}>
                <span>{loading ? 'MISE À JOUR...' : 'RÉINITIALISER'}</span>
              </button>
            </form>
          )}

          <div className="security-line">
            <span className="security-dot"></span>
            ACCÈS SÉCURISÉ — HOSCH MAROC
          </div>
        </section>
      </main>

      <footer className="rp-footer">HOSCH MAROC S.A.R.L. — MOHAMMEDIA</footer>

      <style>{`
        * { box-sizing: border-box; }
        .rp-page {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 45%, rgba(242,111,33,0.055), transparent 32%),
            linear-gradient(135deg, #090a0c 0%, #0d0f12 45%, #08090b 100%);
          color: #f1f1f1;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .background-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.55;
          background-image:
            linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: linear-gradient(to bottom, black 0%, black 70%, transparent 100%);
          -webkit-mask-image: linear-gradient(to bottom, black 0%, black 70%, transparent 100%);
        }
        .rp-header {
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
        .brand-area { display: flex; align-items: center; }
        .hosch-logo { width: 126px; height: auto; max-height: 60px; object-fit: contain; display: block; }
        .header-title {
          display: flex; align-items: center; gap: 12px;
          color: #73757A; font-size: 10px; letter-spacing: 2px; text-transform: uppercase;
        }
        .header-title-line { width: 30px; height: 1px; background: #F26F21; }
        .rp-main {
          position: relative; z-index: 1;
          min-height: calc(100vh - 146px);
          display: flex; justify-content: center; align-items: flex-start;
          padding: 42px 20px 70px;
        }
        .rp-card {
          position: relative; width: 100%; max-width: 440px;
          padding: 31px 34px 26px;
          background: linear-gradient(145deg, rgba(23,25,29,0.97), rgba(14,16,19,0.97));
          border: 1px solid rgba(255,255,255,0.075);
          border-radius: 10px;
          box-shadow: 0 28px 80px rgba(0,0,0,0.48), 0 0 0 1px rgba(255,255,255,0.015);
          animation: cardAppear 0.45s ease-out;
        }
        @keyframes cardAppear {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .card-top-line {
          position: absolute; top: -1px; left: 32px; right: 32px; height: 2px;
          background: linear-gradient(90deg, transparent, #F26F21, transparent);
          opacity: 0.9;
        }
        .card-header { display: flex; align-items: center; gap: 14px; margin-bottom: 26px; }
        .card-icon {
          width: 43px; height: 43px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          color: #F26F21; border: 1px solid rgba(242,111,33,0.28);
          background: rgba(242,111,33,0.055); border-radius: 8px;
        }
        .card-header h1 { margin: 0 0 4px; color: #f4f4f4; font-size: 17px; font-weight: 700; letter-spacing: 1.2px; }
        .card-header p { margin: 0; color: #85878b; font-size: 12px; }
        .error-message {
          display: flex; align-items: center; gap: 9px; margin-bottom: 18px;
          padding: 10px 12px; border: 1px solid rgba(220,70,70,0.25);
          background: rgba(220,70,70,0.06); border-radius: 6px; color: #e88989; font-size: 12px;
        }
        .error-message span {
          width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;
          border-radius: 50%; background: rgba(220,70,70,0.2); font-weight: 700;
        }
        .success-message {
          display: flex; align-items: center; gap: 9px; margin-bottom: 18px;
          padding: 12px; border: 1px solid rgba(88,169,120,0.3);
          background: rgba(88,169,120,0.08); border-radius: 6px; color: #7fc99a; font-size: 13px; line-height: 1.5;
        }
        .success-message span {
          width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; border-radius: 50%; background: rgba(88,169,120,0.2); font-weight: 700;
        }
        .form-group { margin-bottom: 19px; }
        .form-group label {
          display: block; margin-bottom: 8px; color: #a8a9ac;
          font-size: 10px; font-weight: 700; letter-spacing: 1.2px;
        }
        .input-wrapper { position: relative; width: 100%; }
        .input-icon {
          position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
          display: flex; align-items: center; justify-content: center;
          color: #65676b; pointer-events: none; transition: color 0.2s ease;
        }
        .input-wrapper:focus-within .input-icon { color: #F26F21; }
        .input-wrapper input {
          width: 100%; height: 46px; padding: 0 14px 0 43px;
          border: 1px solid #292c31; border-radius: 6px; outline: none;
          background: #101216; color: #ededed; font-size: 13px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .input-wrapper input::placeholder { color: #51545a; }
        .input-wrapper input:hover { border-color: #383b41; }
        .input-wrapper input:focus {
          border-color: rgba(242,111,33,0.7); background: #111318;
          box-shadow: 0 0 0 3px rgba(242,111,33,0.07);
        }
        /* Eye icon — identique à Register.jsx */
        .password-wrapper input {
          padding-right: 48px;
        }
        .password-toggle {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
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
          transition: color 0.2s ease, background 0.2s ease;
        }
        .password-toggle:hover {
          color: #F26F21;
          background: rgba(242,111,33,0.06);
        }
        .password-toggle:focus-visible {
          outline: 1px solid rgba(242,111,33,0.7);
          outline-offset: 1px;
        }
        .password-toggle svg {
          display: block;
        }
        /* Password rules — identique à Register.jsx */
        .password-rules {
          margin-top: 7px;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px;
          color: #5e6166;
          font-size: 8px;
          line-height: 1.4;
        }
        .password-rules span {
          transition: color 0.2s ease;
        }
        .password-rules .valid {
          color: #58a978;
        }
        .password-rules .separator {
          color: #45484d;
        }
        .rp-button {
          width: 100%; height: 47px; display: flex; align-items: center; justify-content: center;
          border: 1px solid #F26F21; border-radius: 6px; background: #F26F21;
          color: #111; font-size: 11px; font-weight: 800; letter-spacing: 1.3px; cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .rp-button:hover:not(:disabled) {
          background: #ff7b2e; box-shadow: 0 8px 24px rgba(242,111,33,0.18); transform: translateY(-1px);
        }
        .rp-button:disabled { opacity: 0.6; cursor: not-allowed; }
        .security-line {
          margin-top: 20px; display: flex; align-items: center; justify-content: center; gap: 7px;
          color: #55585d; font-size: 8px; font-weight: 700; letter-spacing: 1.1px;
        }
        .security-dot {
          width: 5px; height: 5px; border-radius: 50%; background: #F26F21;
          box-shadow: 0 0 7px rgba(242,111,33,0.5);
        }
        .rp-footer {
          position: absolute; z-index: 2; bottom: 17px; left: 0; right: 0;
          text-align: center; color: #414348; font-size: 9px; font-weight: 600; letter-spacing: 1px;
        }
        @media (max-width: 700px) {
          .rp-header { height: 82px; padding: 0 22px; }
          .hosch-logo { width: 102px; max-height: 50px; }
          .header-title { display: none; }
          .rp-main { min-height: calc(100vh - 132px); padding: 28px 16px 65px; }
          .rp-card { padding: 27px 23px 23px; }
          .password-rules { font-size: 7.5px; }
        }
        @media (max-width: 430px) {
          .rp-header { padding: 0 16px; }
          .hosch-logo { width: 88px; }
          .password-rules { gap: 3px; font-size: 7px; }
        }
      `}</style>
    </div>
  );
}

export default ResetPassword;