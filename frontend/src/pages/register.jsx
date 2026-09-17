import { useState } from 'react';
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

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'technicien',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
    setSuccess('');
  };

  const passwordRules = {
    length: form.password.length >= 8,
    uppercase: /[A-Z]/.test(form.password),
    lowercase: /[a-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    special: /[^A-Za-z0-9]/.test(form.password),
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
    setSuccess('');

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirmPassword ||
      !form.role
    ) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    if (!passwordValid) {
      setError('Le mot de passe ne respecte pas les exigences de sécurité.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      await axios.post('http://localhost:5000/api/auth/register', {
        nom: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
      });

      setSuccess('Compte créé avec succès. Redirection...');

      setTimeout(() => {
        navigate('/login');
      }, 1800);
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de la création du compte.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="background-grid"></div>

      <header className="register-header">
        <div className="brand-area">
          <img src={logo} alt="HOSCH Maroc" className="hosch-logo" />
        </div>

        <div className="header-title">
          <div className="header-title-line"></div>
          SYSTÈME DE GESTION
        </div>
      </header>

      <main className="register-main">
        <section className="register-card">
          <div className="card-top-line"></div>

          <div className="card-header">
            <div className="card-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M19 8v6" />
                <path d="M22 11h-6" />
              </svg>
            </div>

            <div>
              <h1>CRÉER UN COMPTE</h1>
              <p>Créez votre accès au système HOSCH</p>
            </div>
          </div>

          {error && (
            <div className="error-message">
              <span>!</span>
              {error}
            </div>
          )}

          {success && (
            <div className="success-message">
              <span>✓</span>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            <div className="form-group">
              <label htmlFor="fullName">NOM COMPLET</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5" />
                  </svg>
                </span>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Votre nom complet"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">ADRESSE E-MAIL</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="exemple@hosch.ma"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="form-group password-group">
              <label htmlFor="password">MOT DE PASSE</label>
              <div className="input-wrapper password-wrapper">
                <span className="input-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="10" width="16" height="10" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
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
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={handleChange}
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

            <div className="form-group role-group">
              <label htmlFor="role">RÔLE</label>
              <div className="input-wrapper role-wrapper">
                <span className="input-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3 5 6v5c0 4.6 2.9 8.4 7 10 4.1-1.6 7-5.4 7-10V6l-7-3Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </span>
                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="role-select"
                >
                  <option value="technicien">Technicien</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              <p className="role-info">
                Le rôle détermine les fonctionnalités et les permissions disponibles dans le système.
              </p>
            </div>

            <button type="submit" className="register-button" disabled={loading}>
              <span>{loading ? 'CRÉATION EN COURS...' : 'CRÉER LE COMPTE'}</span>
            </button>
          </form>

          <div className="login-section">
            <span>Vous avez déjà un compte ?</span>
            <button type="button" onClick={() => navigate('/login')}>
              Se connecter
            </button>
          </div>

          <div className="security-line">
            <span className="security-dot"></span>
            ACCÈS SÉCURISÉ — HOSCH MAROC
          </div>
        </section>
      </main>

      <footer className="register-footer">HOSCH MAROC S.A.R.L. — MOHAMMEDIA</footer>

      <style>{`
        * { box-sizing: border-box; }
        .register-page {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 42%, rgba(242, 111, 33, 0.055), transparent 32%),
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
            linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: linear-gradient(to bottom, black 0%, black 70%, transparent 100%);
          -webkit-mask-image: linear-gradient(to bottom, black 0%, black 70%, transparent 100%);
        }
        .register-header {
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
        .register-main {
          position: relative; z-index: 1;
          min-height: calc(100vh - 146px);
          display: flex; justify-content: center; align-items: flex-start;
          padding: 32px 20px 70px;
        }
        .register-card {
          position: relative; width: 100%; max-width: 470px;
          padding: 29px 34px 25px;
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
        .card-header { display: flex; align-items: center; gap: 14px; margin-bottom: 23px; }
        .card-icon {
          width: 43px; height: 43px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          color: #F26F21; border: 1px solid rgba(242,111,33,0.28);
          background: rgba(242,111,33,0.055); border-radius: 8px;
        }
        .card-header h1 { margin: 0 0 4px; color: #f4f4f4; font-size: 19px; font-weight: 700; letter-spacing: 1.4px; }
        .card-header p { margin: 0; color: #85878b; font-size: 11px; }
        .error-message {
          display: flex; align-items: center; gap: 9px; margin-bottom: 17px;
          padding: 10px 12px; border: 1px solid rgba(220,70,70,0.25);
          background: rgba(220,70,70,0.06); border-radius: 6px; color: #e88989; font-size: 12px;
        }
        .error-message span {
          width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;
          border-radius: 50%; background: rgba(220,70,70,0.2); font-weight: 700;
        }
        .success-message {
          display: flex; align-items: center; gap: 9px; margin-bottom: 17px;
          padding: 10px 12px; border: 1px solid rgba(88,169,120,0.3);
          background: rgba(88,169,120,0.08); border-radius: 6px; color: #7fc99a; font-size: 12px;
        }
        .success-message span {
          width: 18px; height: 18px; display: flex; align-items: center; justify-content: center;
          border-radius: 50%; background: rgba(88,169,120,0.2); font-weight: 700;
        }
        .form-group { margin-bottom: 15px; }
        .form-group label {
          display: block; margin-bottom: 7px; color: #a8a9ac;
          font-size: 10px; font-weight: 700; letter-spacing: 1.2px;
        }
        .input-wrapper { position: relative; width: 100%; }
        .input-icon {
          position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
          display: flex; align-items: center; justify-content: center;
          color: #65676b; pointer-events: none; transition: color 0.2s ease; z-index: 2;
        }
        .input-wrapper:focus-within .input-icon { color: #F26F21; }
        .input-wrapper input, .role-select {
          width: 100%; height: 43px; padding: 0 14px 0 43px;
          border: 1px solid #292c31; border-radius: 6px; outline: none;
          background: #101216; color: #ededed; font-size: 12.5px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .input-wrapper input::placeholder { color: #51545a; }
        .input-wrapper input:hover, .role-select:hover { border-color: #383b41; }
        .input-wrapper input:focus, .role-select:focus {
          border-color: rgba(242,111,33,0.7); background: #111318;
          box-shadow: 0 0 0 3px rgba(242,111,33,0.07);
        }
        .password-wrapper input { padding-right: 48px; }
        .password-toggle {
          position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
          width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
          padding: 0; border: none; border-radius: 6px; background: transparent;
          color: #77787C; cursor: pointer; transition: color 0.2s ease, background 0.2s ease;
        }
        .password-toggle:hover { color: #F26F21; background: rgba(242,111,33,0.06); }
        .password-toggle:focus-visible { outline: 1px solid rgba(242,111,33,0.7); outline-offset: 1px; }
        .password-toggle svg { display: block; }
        .password-rules {
          margin-top: 7px; display: flex; align-items: center; flex-wrap: wrap;
          gap: 4px; color: #5e6166; font-size: 8px; line-height: 1.4;
        }
        .password-rules span { transition: color 0.2s ease; }
        .password-rules .valid { color: #58a978; }
        .password-rules .separator { color: #45484d; }
        .role-group { margin-bottom: 17px; }
        .role-select {
          appearance: none; -webkit-appearance: none; cursor: pointer; padding-right: 38px;
          background-image:
            linear-gradient(45deg, transparent 50%, #77787C 50%),
            linear-gradient(135deg, #77787C 50%, transparent 50%);
          background-position: calc(100% - 18px) 18px, calc(100% - 13px) 18px;
          background-size: 5px 5px, 5px 5px;
          background-repeat: no-repeat;
        }
        .role-select option { background: #101216; color: #ededed; }
        .role-info { margin: 6px 1px 0; color: #5e6166; font-size: 8px; line-height: 1.4; }
        .register-button {
          width: 100%; height: 45px; display: flex; align-items: center; justify-content: center;
          border: 1px solid #F26F21; border-radius: 6px; background: #F26F21;
          color: #111; font-size: 10.5px; font-weight: 800; letter-spacing: 1.2px; cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .register-button:hover:not(:disabled) {
          background: #ff7b2e; box-shadow: 0 8px 24px rgba(242,111,33,0.18); transform: translateY(-1px);
        }
        .register-button:disabled { opacity: 0.6; cursor: not-allowed; }
        .register-button:active { transform: translateY(0); }
        .login-section {
          margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.06);
          display: flex; align-items: center; justify-content: center; gap: 5px;
          flex-wrap: wrap; color: #77797d; font-size: 10.5px; text-align: center;
        }
        .login-section button {
          padding: 0; border: none; background: transparent; color: #F26F21;
          font-size: 10.5px; font-weight: 600; cursor: pointer; transition: color 0.2s ease;
        }
        .login-section button:hover { color: #ff914f; text-decoration: underline; text-underline-offset: 3px; }
        .security-line {
          margin-top: 16px; display: flex; align-items: center; justify-content: center; gap: 7px;
          color: #55585d; font-size: 8px; font-weight: 700; letter-spacing: 1.1px;
        }
        .security-dot {
          width: 5px; height: 5px; border-radius: 50%; background: #F26F21;
          box-shadow: 0 0 7px rgba(242,111,33,0.5);
        }
        .register-footer {
          position: absolute; z-index: 2; bottom: 17px; left: 0; right: 0;
          text-align: center; color: #414348; font-size: 9px; font-weight: 600; letter-spacing: 1px;
        }
        @media (max-width: 700px) {
          .register-header { height: 82px; padding: 0 22px; }
          .hosch-logo { width: 102px; max-height: 50px; }
          .header-title { display: none; }
          .register-main { min-height: calc(100vh - 132px); padding: 25px 16px 65px; }
          .register-card { padding: 27px 23px 23px; }
          .card-header h1 { font-size: 17px; }
          .card-header p { font-size: 10px; }
          .password-rules { font-size: 7.5px; }
          .role-info { font-size: 7.5px; }
          .register-footer { font-size: 8px; bottom: 12px; }
        }
        @media (max-width: 430px) {
          .register-header { padding: 0 16px; }
          .hosch-logo { width: 88px; }
          .register-main { padding-top: 20px; }
          .register-card { padding: 24px 19px 20px; }
          .card-header { margin-bottom: 21px; }
          .card-icon { width: 39px; height: 39px; }
          .password-rules { gap: 3px; font-size: 7px; }
          .role-info { font-size: 7px; }
        }
      `}</style>
    </div>
  );
}

export default Register;