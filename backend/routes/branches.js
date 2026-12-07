const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
// ======================================================
// GET - Recuperer les branches d'un site
// ou les sous-branches d'une branche precise
// URL : GET /api/branches?societe_id=1&parent_branch_id=null
// ======================================================
router.get('/', verifyToken, async (req, res) => {
  try {
    const { societe_id, parent_branch_id } = req.query;
    if (!societe_id) {
      return res.status(400).json({
        message: 'societe_id est obligatoire.'
      });
    }
    let query = `
      SELECT
        b.id,
        b.societe_id,
        b.parent_branch_id,
        b.nom,
        b.image_url,
        b.created_at,
        (
          SELECT COUNT(*)
          FROM branches b2
          WHERE b2.parent_branch_id = b.id
        ) AS children_count,
        (
          SELECT COUNT(*)
          FROM convoyeurs c
          WHERE c.branch_id = b.id
        ) AS convoyeurs_count
      FROM branches b
      WHERE b.societe_id = ?
    `;
    const params = [societe_id];
    if (
      parent_branch_id === 'null' ||
      parent_branch_id === null ||
      parent_branch_id === undefined
    ) {
      query += ` AND b.parent_branch_id IS NULL`;
    } else {
      query += ` AND b.parent_branch_id = ?`;
      params.push(parent_branch_id);
    }
    query += ` ORDER BY b.id ASC`;
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/branches :', error);
    res.status(500).json({
      message: 'Erreur lors du chargement des branches.'
    });
  }
});
// ======================================================
// GET - Recuperer une seule branche
// URL : GET /api/branches/:id
// ======================================================
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `
      SELECT
        b.id,
        b.societe_id,
        b.parent_branch_id,
        b.nom,
        b.image_url,
        b.created_at,
        (
          SELECT COUNT(*)
          FROM branches b2
          WHERE b2.parent_branch_id = b.id
        ) AS children_count,
        (
          SELECT COUNT(*)
          FROM convoyeurs c
          WHERE c.branch_id = b.id
        ) AS convoyeurs_count
      FROM branches b
      WHERE b.id = ?
      `,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Branche introuvable.'
      });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Erreur GET /api/branches/:id :', error);
    res.status(500).json({
      message: 'Erreur lors de la recuperation de la branche.'
    });
  }
});
// ======================================================
// POST - Ajouter une nouvelle branche
// Admin et technicien autorises
// URL : POST /api/branches
// Body :
// {
//   "societe_id": 1,
//   "parent_branch_id": null,
//   "nom": "PORT",
//   "image_url": null
// }
// ======================================================
router.post('/', verifyToken, async (req, res) => {
  try {
    const {
      societe_id,
      parent_branch_id = null,
      nom,
      image_url
    } = req.body;
    if (!societe_id) {
      return res.status(400).json({
        message: 'societe_id est obligatoire.'
      });
    }
    if (!nom || typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom de la branche est obligatoire.'
      });
    }
    const branchName = nom.trim();
    // Verifier que le site existe
    const [siteRows] = await pool.query(
      'SELECT id, nom FROM societes WHERE id = ?',
      [societe_id]
    );
    if (siteRows.length === 0) {
      return res.status(404).json({
        message: "Le site selectionne n'existe pas."
      });
    }
    // Verifier la branche parente, si elle existe
    if (parent_branch_id !== null) {
      const [parentRows] = await pool.query(
        `
        SELECT id
        FROM branches
        WHERE id = ? AND societe_id = ?
        `,
        [parent_branch_id, societe_id]
      );
      if (parentRows.length === 0) {
        return res.status(404).json({
          message: "La branche parente selectionnee n'existe pas."
        });
      }
    }
    // Verifier les doublons dans le meme niveau
    let duplicateQuery = `
      SELECT id
      FROM branches
      WHERE societe_id = ?
        AND LOWER(TRIM(nom)) = LOWER(TRIM(?))
    `;
    const duplicateParams = [societe_id, branchName];
    if (parent_branch_id === null) {
      duplicateQuery += ' AND parent_branch_id IS NULL';
    } else {
      duplicateQuery += ' AND parent_branch_id = ?';
      duplicateParams.push(parent_branch_id);
    }
    const [existingRows] = await pool.query(
      duplicateQuery,
      duplicateParams
    );
    if (existingRows.length > 0) {
      return res.status(409).json({
        message: 'Cette branche existe deja dans ce site.'
      });
    }
    // Image facultative
    const imageUrl =
      image_url && String(image_url).trim()
        ? String(image_url).trim()
        : null;
    // Ajouter la branche
    const [result] = await pool.query(
      `
      INSERT INTO branches
        (societe_id, parent_branch_id, nom, image_url)
      VALUES (?, ?, ?, ?)
      `,
      [
        societe_id,
        parent_branch_id,
        branchName,
        imageUrl
      ]
    );
    // Recuperer la branche ajoutee
    const [newBranchRows] = await pool.query(
      `
      SELECT
        id,
        societe_id,
        parent_branch_id,
        nom,
        image_url,
        created_at
      FROM branches
      WHERE id = ?
      `,
      [result.insertId]
    );
    return res.status(201).json({
      message: 'Branche ajoutee avec succes.',
      branch: newBranchRows[0]
    });
  } catch (error) {
    console.error('Erreur POST /api/branches :', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Cette branche existe deja dans ce site.'
      });
    }
    return res.status(500).json({
      message: "Erreur lors de l'ajout de la branche."
    });
  }
});
// ======================================================
// PUT - Modifier une branche
// Admin uniquement
// URL : PUT /api/branches/:id
// ======================================================
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, image_url } = req.body;
    if (!nom || typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom de la branche est obligatoire.'
      });
    }
    const branchName = nom.trim();
    const [branchRows] = await pool.query(
      `
      SELECT id, societe_id, parent_branch_id, image_url
      FROM branches
      WHERE id = ?
      `,
      [id]
    );
    if (branchRows.length === 0) {
      return res.status(404).json({
        message: 'Branche introuvable.'
      });
    }
    const societeId = branchRows[0].societe_id;
    const parentBranchId = branchRows[0].parent_branch_id;
    // Eviter les doublons
    let duplicateQuery = `
      SELECT id
      FROM branches
      WHERE societe_id = ?
        AND LOWER(TRIM(nom)) = LOWER(TRIM(?))
        AND id <> ?
    `;
    const duplicateParams = [
      societeId,
      branchName,
      id
    ];
    if (parentBranchId === null) {
      duplicateQuery += ' AND parent_branch_id IS NULL';
    } else {
      duplicateQuery += ' AND parent_branch_id = ?';
      duplicateParams.push(parentBranchId);
    }
    const [duplicateRows] = await pool.query(
      duplicateQuery,
      duplicateParams
    );
    if (duplicateRows.length > 0) {
      return res.status(409).json({
        message: 'Cette branche existe deja dans ce site.'
      });
    }
    // Image non envoyee : conserver l'image actuelle
    // Image vide ou null : supprimer l'image
    const imageUrl =
      image_url === undefined
        ? branchRows[0].image_url
        : image_url && String(image_url).trim()
          ? String(image_url).trim()
          : null;
    await pool.query(
      `
      UPDATE branches
      SET nom = ?, image_url = ?
      WHERE id = ?
      `,
      [branchName, imageUrl, id]
    );
    const [updatedRows] = await pool.query(
      `
      SELECT
        id,
        societe_id,
        parent_branch_id,
        nom,
        image_url,
        created_at
      FROM branches
      WHERE id = ?
      `,
      [id]
    );
    return res.json({
      message: 'Branche modifiee avec succes.',
      branch: updatedRows[0]
    });
  } catch (error) {
    console.error('Erreur PUT /api/branches/:id :', error);
    return res.status(500).json({
      message: 'Erreur lors de la modification de la branche.'
    });
  }
});
// ======================================================
// DELETE - Supprimer une branche
// Admin uniquement
// URL : DELETE /api/branches/:id
// ======================================================
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT id FROM branches WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Branche introuvable.'
      });
    }
    await pool.query(
      'DELETE FROM branches WHERE id = ?',
      [id]
    );
    return res.json({
      message: 'Branche supprimee avec succes.'
    });
  } catch (error) {
    console.error('Erreur DELETE /api/branches/:id :', error);
    return res.status(500).json({
      message: 'Erreur lors de la suppression de la branche.'
    });
  }
});
module.exports = router;