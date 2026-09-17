const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');

// Liste des societes, avec le nombre de branches de premier niveau
// et le nombre de convoyeurs directement rattaches au site (branch_id NULL).
// Ces deux compteurs permettent au frontend de decider automatiquement
// vers quelle vue naviguer en cliquant sur un site.
router.get('/', verifyToken, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      s.*,
      (
        SELECT COUNT(*) FROM branches b
        WHERE b.societe_id = s.id AND b.parent_branch_id IS NULL
      ) AS branches_count,
      (
        SELECT COUNT(*) FROM convoyeurs c
        WHERE c.societe_id = s.id AND c.branch_id IS NULL
      ) AS convoyeurs_count
    FROM societes s
    ORDER BY s.nom
  `);
  res.json(rows);
});

// Ajouter une societe (admin uniquement)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  const { nom, logo_url } = req.body;
  const [result] = await pool.query(
    'INSERT INTO societes (nom, logo_url) VALUES (?, ?)',
    [nom, logo_url || null]
  );
  res.status(201).json({ id: result.insertId, nom, logo_url });
});

// Modifier
router.put('/:id', verifyToken, async (req, res) => {
  const { nom, logo_url } = req.body;
  await pool.query('UPDATE societes SET nom = ?, logo_url = ? WHERE id = ?', [nom, logo_url, req.params.id]);
  res.json({ message: 'Societe mise a jour' });
});

// Supprimer (admin uniquement)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM societes WHERE id = ?', [req.params.id]);
  res.json({ message: 'Societe supprimee' });
});

module.exports = router;
