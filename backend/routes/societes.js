const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');

// ======================================================
// GET - Liste des societes
// Accessible a tous les utilisateurs connectes
// ======================================================
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        s.*,
        (
          SELECT COUNT(*)
          FROM branches b
          WHERE b.societe_id = s.id
            AND b.parent_branch_id IS NULL
        ) AS branches_count,
        (
          SELECT COUNT(*)
          FROM convoyeurs c
          WHERE c.societe_id = s.id
            AND c.branch_id IS NULL
        ) AS convoyeurs_count
      FROM societes s
      ORDER BY s.nom
    `);

    return res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/societes :', error);

    return res.status(500).json({
      message: 'Erreur lors du chargement des sites.',
    });
  }
});

// ======================================================
// POST - Ajouter un site
// Admin et technicien autorises
// ======================================================
router.post('/', verifyToken, async (req, res) => {
  try {
    const { nom, logo_url } = req.body;

    if (typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du site est obligatoire.',
      });
    }

    const siteNom = nom.trim();

    const logoUrl =
      logo_url && String(logo_url).trim()
        ? String(logo_url).trim()
        : null;

    // Verifier si le site existe deja
    const [existingRows] = await pool.query(
      `
        SELECT id
        FROM societes
        WHERE LOWER(TRIM(nom)) = LOWER(TRIM(?))
        LIMIT 1
      `,
      [siteNom]
    );

    if (existingRows.length > 0) {
      return res.status(409).json({
        message: 'Ce site existe deja.',
      });
    }

    const [result] = await pool.query(
      `
        INSERT INTO societes (nom, logo_url)
        VALUES (?, ?)
      `,
      [siteNom, logoUrl]
    );

    const [rows] = await pool.query(
      `
        SELECT
          id,
          nom,
          logo_url
        FROM societes
        WHERE id = ?
      `,
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Site ajoute avec succes.',
      site: rows[0],
    });
  } catch (error) {
    console.error('Erreur POST /api/societes :', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Ce site existe deja.',
      });
    }

    return res.status(500).json({
      message: "Erreur lors de l'ajout du site.",
    });
  }
});

// ======================================================
// PUT - Modifier un site
// Admin uniquement
// ======================================================
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const siteId = Number(req.params.id);
    const { nom, logo_url } = req.body;

    if (!Number.isInteger(siteId) || siteId <= 0) {
      return res.status(400).json({
        message: 'ID du site invalide.',
      });
    }

    if (typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du site est obligatoire.',
      });
    }

    const siteNom = nom.trim();

    const logoUrl =
      logo_url && String(logo_url).trim()
        ? String(logo_url).trim()
        : null;

    const [existingRows] = await pool.query(
      'SELECT id FROM societes WHERE id = ?',
      [siteId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        message: 'Site introuvable.',
      });
    }

    const [duplicateRows] = await pool.query(
      `
        SELECT id
        FROM societes
        WHERE LOWER(TRIM(nom)) = LOWER(TRIM(?))
          AND id <> ?
        LIMIT 1
      `,
      [siteNom, siteId]
    );

    if (duplicateRows.length > 0) {
      return res.status(409).json({
        message: 'Un autre site porte deja ce nom.',
      });
    }

    await pool.query(
      `
        UPDATE societes
        SET nom = ?, logo_url = ?
        WHERE id = ?
      `,
      [siteNom, logoUrl, siteId]
    );

    const [rows] = await pool.query(
      `
        SELECT id, nom, logo_url
        FROM societes
        WHERE id = ?
      `,
      [siteId]
    );

    return res.json({
      message: 'Site modifie avec succes.',
      site: rows[0],
    });
  } catch (error) {
    console.error('Erreur PUT /api/societes/:id :', error);

    return res.status(500).json({
      message: 'Erreur lors de la modification du site.',
    });
  }
});

// ======================================================
// DELETE - Supprimer un site
// Admin uniquement
// ======================================================
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const siteId = Number(req.params.id);

    if (!Number.isInteger(siteId) || siteId <= 0) {
      return res.status(400).json({
        message: 'ID du site invalide.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id FROM societes WHERE id = ?',
      [siteId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Site introuvable.',
      });
    }

    await pool.query(
      'DELETE FROM societes WHERE id = ?',
      [siteId]
    );

    return res.json({
      message: 'Site supprime avec succes.',
    });
  } catch (error) {
    console.error('Erreur DELETE /api/societes/:id :', error);

    return res.status(500).json({
      message: 'Erreur lors de la suppression du site.',
    });
  }
});

module.exports = router;