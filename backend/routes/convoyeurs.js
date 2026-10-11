const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');
// ======================================================
// Fonctions utilitaires
// ======================================================
// Verifier si une valeur est un identifiant numerique positif
function isValidId(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}
// Nettoyer les URL : une valeur vide devient NULL
function cleanUrl(value) {
  if (value === undefined) return undefined;
  if (value === null || String(value).trim() === '') return null;
  return String(value).trim();
}
// ======================================================
// GET - Recuperer les convoyeurs d'un site ou d'un bloc
// Admin et technicien autorises
// ======================================================
router.get('/', verifyToken, async (req, res) => {
  try {
    const { societe_id, branch_id } = req.query;
    // Le site est obligatoire
    if (!isValidId(societe_id)) {
      return res.status(400).json({
        message: 'ID du site invalide ou manquant.',
      });
    }
    let sql = `
      SELECT
        id,
        societe_id,
        branch_id,
        nom,
        schema_image_url,
        qr_code_url,
        image_url,
        latitude,
        longitude,
        created_at
      FROM convoyeurs
      WHERE societe_id = ?
    `;
    const params = [Number(societe_id)];
    // Sans branch_id, recuperer les convoyeurs directement rattaches au site
    if (
      branch_id === undefined ||
      branch_id === null ||
      branch_id === '' ||
      branch_id === 'null'
    ) {
      sql += ' AND branch_id IS NULL';
    } else {
      if (!isValidId(branch_id)) {
        return res.status(400).json({
          message: 'ID du bloc invalide.',
        });
      }
      sql += ' AND branch_id = ?';
      params.push(Number(branch_id));
    }
    sql += ' ORDER BY nom ASC';
    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/convoyeurs :', error);
    return res.status(500).json({
      message: 'Erreur lors du chargement des convoyeurs.',
    });
  }
});
// ======================================================
// GET - Recuperer un convoyeur par son ID
// Admin et technicien autorises
// ======================================================
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);
    if (!isValidId(convoyeurId)) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }
    const [rows] = await pool.query(
      `
        SELECT
          id,
          societe_id,
          branch_id,
          nom,
          schema_image_url,
          qr_code_url,
          image_url,
          latitude,
          longitude,
          created_at
        FROM convoyeurs
        WHERE id = ?
        LIMIT 1
      `,
      [convoyeurId]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Convoyeur introuvable.',
      });
    }
    return res.json(rows[0]);
  } catch (error) {
    console.error('Erreur GET /api/convoyeurs/:id :', error);
    return res.status(500).json({
      message: 'Erreur lors du chargement du convoyeur.',
    });
  }
});
// ======================================================
// POST - Ajouter un convoyeur
// Admin et technicien autorises
// ======================================================
router.post('/', verifyToken, async (req, res) => {
  try {
    const {
      societe_id,
      branch_id,
      nom,
      schema_image_url,
      qr_code_url,
      image_url,
    } = req.body;
    // Verifier les champs obligatoires
    if (!isValidId(societe_id)) {
      return res.status(400).json({
        message: 'Un ID de site valide est obligatoire.',
      });
    }
    if (typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du convoyeur est obligatoire.',
      });
    }
    const siteId = Number(societe_id);
    const convoyeurNom = nom.trim();
    // Le convoyeur peut etre rattache directement au site
    // ou a un bloc precis
    let branchId = null;
    if (
      branch_id !== undefined &&
      branch_id !== null &&
      branch_id !== '' &&
      branch_id !== 'null'
    ) {
      if (!isValidId(branch_id)) {
        return res.status(400).json({
          message: 'ID du bloc invalide.',
        });
      }
      branchId = Number(branch_id);
    }
    // Verifier que le site existe
    const [sites] = await pool.query(
      'SELECT id FROM societes WHERE id = ? LIMIT 1',
      [siteId]
    );
    if (sites.length === 0) {
      return res.status(404).json({
        message: 'Site introuvable.',
      });
    }
    // Si un bloc est fourni, verifier qu'il appartient au site
    if (branchId !== null) {
      const [branches] = await pool.query(
        `
          SELECT id
          FROM branches
          WHERE id = ? AND societe_id = ?
          LIMIT 1
        `,
        [branchId, siteId]
      );
      if (branches.length === 0) {
        return res.status(400).json({
          message: 'Le bloc selectionne n’appartient pas a ce site.',
        });
      }
    }
    const schemaUrl = cleanUrl(schema_image_url) ?? null;
    const qrUrl = cleanUrl(qr_code_url) ?? null;
    const imageUrl = cleanUrl(image_url) ?? null;
    const [result] = await pool.query(
      `
        INSERT INTO convoyeurs (
          societe_id,
          branch_id,
          nom,
          schema_image_url,
          qr_code_url,
          image_url
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        siteId,
        branchId,
        convoyeurNom,
        schemaUrl,
        qrUrl,
        imageUrl,
      ]
    );
    const [rows] = await pool.query(
      `
        SELECT
          id,
          societe_id,
          branch_id,
          nom,
          schema_image_url,
          qr_code_url,
          image_url,
          latitude,
          longitude,
          created_at
        FROM convoyeurs
        WHERE id = ?
      `,
      [result.insertId]
    );
    return res.status(201).json({
      message: 'Convoyeur ajoute avec succes.',
      convoyeur: rows[0],
    });
  } catch (error) {
    console.error('Erreur POST /api/convoyeurs :', error);
    return res.status(500).json({
      message: "Erreur lors de l'ajout du convoyeur.",
    });
  }
});
// ======================================================
// PUT - Modifier les informations d'un convoyeur
// Admin uniquement
// ======================================================
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);
    const {
      nom,
      schema_image_url,
      qr_code_url,
      image_url,
    } = req.body;
    if (!isValidId(convoyeurId)) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }
    if (typeof nom !== 'string' || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du convoyeur est obligatoire.',
      });
    }
    // Recuperer les informations actuelles
    const [existingRows] = await pool.query(
      `
        SELECT
          id,
          schema_image_url,
          qr_code_url,
          image_url
        FROM convoyeurs
        WHERE id = ?
        LIMIT 1
      `,
      [convoyeurId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({
        message: 'Convoyeur introuvable.',
      });
    }
    const existing = existingRows[0];
    // Conserver les anciennes images si les champs ne sont pas envoyes.
    // Une chaine vide ou NULL permet de supprimer une image existante.
    const schemaUrl =
      schema_image_url === undefined
        ? existing.schema_image_url
        : cleanUrl(schema_image_url);
    const qrUrl =
      qr_code_url === undefined
        ? existing.qr_code_url
        : cleanUrl(qr_code_url);
    const imageUrl =
      image_url === undefined
        ? existing.image_url
        : cleanUrl(image_url);
    await pool.query(
      `
        UPDATE convoyeurs
        SET
          nom = ?,
          schema_image_url = ?,
          qr_code_url = ?,
          image_url = ?
        WHERE id = ?
      `,
      [
        nom.trim(),
        schemaUrl,
        qrUrl,
        imageUrl,
        convoyeurId,
      ]
    );
    const [updatedRows] = await pool.query(
      `
        SELECT
          id,
          societe_id,
          branch_id,
          nom,
          schema_image_url,
          qr_code_url,
          image_url,
          latitude,
          longitude,
          created_at
        FROM convoyeurs
        WHERE id = ?
      `,
      [convoyeurId]
    );
    return res.json({
      message: 'Convoyeur modifie avec succes.',
      convoyeur: updatedRows[0],
    });
  } catch (error) {
    console.error('Erreur PUT /api/convoyeurs/:id :', error);
    return res.status(500).json({
      message: 'Erreur lors de la modification du convoyeur.',
    });
  }
});
// ======================================================
// PUT - Mettre a jour la position GPS d'un convoyeur
// Admin et technicien autorises
// ======================================================
router.put('/:id/location', verifyToken, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);
    const { latitude, longitude } = req.body;
    if (!isValidId(convoyeurId)) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }
    if (
      latitude === undefined ||
      latitude === null ||
      latitude === '' ||
      longitude === undefined ||
      longitude === null ||
      longitude === ''
    ) {
      return res.status(400).json({
        message: 'La latitude et la longitude sont obligatoires.',
      });
    }
    const lat = Number(latitude);
    const lon = Number(longitude);
    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lon) ||
      lon < -180 ||
      lon > 180
    ) {
      return res.status(400).json({
        message: 'Les coordonnees GPS sont invalides.',
      });
    }
    const [existingRows] = await pool.query(
      'SELECT id FROM convoyeurs WHERE id = ? LIMIT 1',
      [convoyeurId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({
        message: 'Convoyeur introuvable.',
      });
    }
    await pool.query(
      `
        UPDATE convoyeurs
        SET latitude = ?, longitude = ?
        WHERE id = ?
      `,
      [lat, lon, convoyeurId]
    );
    return res.json({
      message: 'Position GPS mise a jour avec succes.',
      latitude: lat,
      longitude: lon,
    });
  } catch (error) {
    console.error(
      'Erreur PUT /api/convoyeurs/:id/location :',
      error
    );
    return res.status(500).json({
      message: 'Erreur lors de la mise a jour de la position GPS.',
    });
  }
});
// ======================================================
// DELETE - Supprimer un convoyeur
// Admin uniquement
// ======================================================
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);
    if (!isValidId(convoyeurId)) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }
    const [rows] = await pool.query(
      'SELECT id FROM convoyeurs WHERE id = ? LIMIT 1',
      [convoyeurId]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Convoyeur introuvable.',
      });
    }
    await pool.query(
      'DELETE FROM convoyeurs WHERE id = ?',
      [convoyeurId]
    );
    return res.json({
      message: 'Convoyeur supprime avec succes.',
    });
  } catch (error) {
    console.error('Erreur DELETE /api/convoyeurs/:id :', error);
    return res.status(500).json({
      message: 'Erreur lors de la suppression du convoyeur.',
    });
  }
});
module.exports = router;