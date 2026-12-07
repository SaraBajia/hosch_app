const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const pool = require('../config/db');

// ======================================================
// SUGGESTIONS D'EMAILS
// GET /api/auth/email-suggestions?prefix=s
// ======================================================
router.get('/email-suggestions', async (req, res) => {
  try {
    const prefix = String(req.query.prefix || '').trim();

    if (!prefix) {
      return res.json({
        emails: []
      });
    }

    const [rows] = await pool.query(
      `
      SELECT email
      FROM users
      WHERE email LIKE ?
      ORDER BY email ASC
      `,
      [`${prefix}%`]
    );

    res.json({
      emails: rows.map((row) => row.email)
    });
  } catch (err) {
    console.error(
      'Erreur GET /api/auth/email-suggestions :',
      err
    );

    res.status(500).json({
      message: 'Erreur serveur'
    });
  }
});

// ======================================================
// INSCRIPTION
// POST /api/auth/register
// ======================================================
router.post('/register', async (req, res) => {
  try {
    const {
      nom,
      email,
      password,
      role
    } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({
        message: 'Tous les champs sont requis'
      });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: 'Cet email existe déjà'
      });
    }

    const password_hash = await bcrypt.hash(
      password,
      10
    );

    const finalRole =
      role === 'admin'
        ? 'admin'
        : 'technicien';

    const [result] = await pool.query(
      `
      INSERT INTO users
      (nom, email, password_hash, role)
      VALUES (?, ?, ?, ?)
      `,
      [
        nom,
        email,
        password_hash,
        finalRole
      ]
    );

    res.status(201).json({
      message: 'Compte créé avec succès',
      userId: result.insertId
    });
  } catch (err) {
    console.error(
      'Erreur POST /api/auth/register :',
      err
    );

    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message
    });
  }
});

// ======================================================
// CONNEXION
// POST /api/auth/login
// ======================================================
router.post('/login', async (req, res) => {
  try {
    const {
      email,
      password
    } = req.body;

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect'
      });
    }

    const user = rows[0];

    const validPassword =
      await bcrypt.compare(
        password,
        user.password_hash
      );

    if (!validPassword) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect'
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        nom: user.nom,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d'
      }
    );

    res.json({
      token,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error(
      'Erreur POST /api/auth/login :',
      err
    );

    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message
    });
  }
});

// ======================================================
// MOT DE PASSE OUBLIÉ
// POST /api/auth/forgot-password
// ======================================================
router.post('/forgot-password', async (req, res) => {
  try {
    const {
      email
    } = req.body;

    if (!email) {
      return res.status(400).json({
        message: 'Email requis'
      });
    }

    const [rows] = await pool.query(
      'SELECT id, email FROM users WHERE email = ?',
      [email]
    );

    // ==================================================
    // VÉRIFICATION : L'EMAIL DOIT ÊTRE ENREGISTRÉ
    // ==================================================
    if (rows.length === 0) {
      return res.status(404).json({
        message:
          "Aucun compte n'est associé à cette adresse e-mail."
      });
    }

    const user = rows[0];

    // ==================================================
    // GÉNÉRATION DU TOKEN
    // ==================================================
    const rawToken =
      crypto.randomBytes(32).toString('hex');

    // Hash du token stocké en base
    const hashedToken =
      crypto
        .createHash('sha256')
        .update(rawToken)
        .digest('hex');

    // Expiration : 1 heure
    const expiresAt =
      new Date(Date.now() + 60 * 60 * 1000);

    await pool.query(
      `
      UPDATE users
      SET reset_token = ?,
          reset_token_expires = ?
      WHERE id = ?
      `,
      [
        hashedToken,
        expiresAt,
        user.id
      ]
    );

    // ==================================================
    // LIEN DE RÉINITIALISATION
    // ==================================================
    const resetLink =
      `${process.env.FRONTEND_URL}/reset-password/${rawToken}`;

    console.log(
      'Lien généré:',
      resetLink
    );

    // ==================================================
    // CONFIGURATION GMAIL
    // ==================================================
    const transporter =
      nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

    // ==================================================
    // ENVOI DE L'EMAIL
    // ==================================================
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',

      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">

          <h2>
            Réinitialisation du mot de passe
          </h2>

          <p>
            Vous avez demandé la réinitialisation de votre mot de passe.
          </p>

          <p>
            Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :
          </p>

          <p>
            <a
              href="${resetLink}"
              style="
                display:inline-block;
                padding:12px 20px;
                background:#F26F21;
                color:white;
                text-decoration:none;
                border-radius:5px;
              "
            >
              Réinitialiser mon mot de passe
            </a>
          </p>

          <p>
            Ce lien est valable pendant 1 heure.
          </p>

          <p>
            Si vous n'êtes pas à l'origine de cette demande,
            vous pouvez ignorer cet email.
          </p>

        </div>
      `
    });

    console.log(
      'Email envoyé avec succès à:',
      user.email
    );

    res.json({
      message:
        'Un lien de réinitialisation a été envoyé à votre adresse e-mail.'
    });

  } catch (err) {
    console.error(
      'Erreur POST /api/auth/forgot-password :',
      err
    );

    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message
    });
  }
});

// ======================================================
// RÉINITIALISATION DU MOT DE PASSE
// POST /api/auth/reset-password/:token
// ======================================================
router.post('/reset-password/:token', async (req, res) => {
  try {
    const {
      token
    } = req.params;

    const {
      password
    } = req.body;

    if (!password) {
      return res.status(400).json({
        message: 'Mot de passe requis'
      });
    }

    // Hash du token reçu
    const hashedToken =
      crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

    const [rows] = await pool.query(
      `
      SELECT id
      FROM users
      WHERE reset_token = ?
      AND reset_token_expires > NOW()
      `,
      [hashedToken]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        message:
          'Lien invalide ou expiré'
      });
    }

    const user = rows[0];

    const password_hash =
      await bcrypt.hash(
        password,
        10
      );

    await pool.query(
      `
      UPDATE users
      SET password_hash = ?,
          reset_token = NULL,
          reset_token_expires = NULL
      WHERE id = ?
      `,
      [
        password_hash,
        user.id
      ]
    );

    res.json({
      message:
        'Mot de passe réinitialisé avec succès'
    });

  } catch (err) {
    console.error(
      'Erreur POST /api/auth/reset-password :',
      err
    );

    res.status(500).json({
      message: 'Erreur serveur',
      error: err.message
    });
  }
});

// ======================================================
// EXPORT
// ======================================================
module.exports = router;