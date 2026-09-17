const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');

// Liste avec filtres. Un rapport peut etre filtre par site, par branche
// (a n'importe quel niveau), et/ou par convoyeur precis.
router.get('/', verifyToken, async (req, res) => {
  const { societe_id, branch_id, convoyeur_id, type, date_from, date_to } = req.query;
  let query = 'SELECT * FROM rapports WHERE 1=1';
  const params = [];

  if (societe_id) { query += ' AND societe_id = ?'; params.push(societe_id); }
  if (branch_id === 'null') { query += ' AND branch_id IS NULL'; }
  else if (branch_id) { query += ' AND branch_id = ?'; params.push(branch_id); }
  if (convoyeur_id) { query += ' AND convoyeur_id = ?'; params.push(convoyeur_id); }
  if (type) { query += ' AND type = ?'; params.push(type); }
  if (date_from) { query += ' AND date_rapport >= ?'; params.push(date_from); }
  if (date_to) { query += ' AND date_rapport <= ?'; params.push(date_to); }

  query += ' ORDER BY date_rapport DESC';
  const [rows] = await pool.query(query, params);
  res.json(rows);
});

// Ajouter un rapport. Il doit toujours preciser societe_id (le contexte
// site), et peut preciser en plus branch_id et/ou convoyeur_id selon
// le niveau exact ou l'utilisateur se trouvait au moment de l'ajout.
router.post('/', verifyToken, async (req, res) => {
  const {
    societe_id, branch_id, convoyeur_id, type, date_rapport,
    convoyeur_nom, convoyeur_prenom,
    contact_nom, contact_fonction, contact_numero,
    intervention_texte, remarque,
    autorisation_image_url, photo_url, video_url, pdf_url
  } = req.body;

  if (!societe_id) {
    return res.status(400).json({ message: 'societe_id est obligatoire.' });
  }

  // pdf autorise seulement pour les rapports de type "controle" et "anomalie"
  const finalPdfUrl = (type === 'controle' || type === 'anomalie') ? (pdf_url || null) : null;

  const [result] = await pool.query(
    `INSERT INTO rapports 
     (societe_id, branch_id, convoyeur_id, type, date_rapport, convoyeur_nom, convoyeur_prenom,
      contact_nom, contact_fonction, contact_numero,
      intervention_texte, remarque, autorisation_image_url, photo_url, video_url, pdf_url, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [societe_id, branch_id || null, convoyeur_id || null, type, date_rapport,
     convoyeur_nom || null, convoyeur_prenom || null,
     contact_nom || null, contact_fonction || null, contact_numero || null,
     intervention_texte || null, remarque || null, autorisation_image_url || null,
     photo_url || null, video_url || null, finalPdfUrl, req.user.id]
  );

  await pool.query(
    'INSERT INTO audit_logs (user_id, action, table_name, record_id, details) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, 'create', 'rapports', result.insertId, `Rapport ${type} créé`]
  );

  res.status(201).json({ id: result.insertId, message: 'Rapport créé' });
});

router.put('/:id', verifyToken, async (req, res) => {
  const fields = req.body;

  if (fields.type === 'intervention') {
    fields.pdf_url = null;
  }

  const keys = Object.keys(fields);
  const setClause = keys.map(k => `${k} = ?`).join(', ');
  const values = keys.map(k => fields[k]);

  await pool.query(`UPDATE rapports SET ${setClause} WHERE id = ?`, [...values, req.params.id]);

  await pool.query(
    'INSERT INTO audit_logs (user_id, action, table_name, record_id, details) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, 'update', 'rapports', req.params.id, 'Rapport modifié']
  );

  res.json({ message: 'Rapport mis à jour' });
});

router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM rapports WHERE id = ?', [req.params.id]);
  await pool.query(
    'INSERT INTO audit_logs (user_id, action, table_name, record_id, details) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, 'delete', 'rapports', req.params.id, 'Rapport supprimé']
  );
  res.json({ message: 'Rapport supprimé' });
});

module.exports = router;
