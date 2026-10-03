const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/auth');

// ======================================================
// GET - Récupérer les convoyeurs
//
// Exemple site sans block :
// GET /api/convoyeurs?societe_id=1&branch_id=null
//
// Exemple block :
// GET /api/convoyeurs?societe_id=1&branch_id=12
// ======================================================
router.get('/', verifyToken, async (req, res) => {
  try {
    const { societe_id, branch_id } = req.query;

    if (!societe_id) {
      return res.status(400).json({
        message: 'societe_id est obligatoire.',
      });
    }

    let query = `
      SELECT
        c.id,
        c.societe_id,
        c.branch_id,
        c.nom,
        c.schema_image_url,
        c.qr_code_url,
        c.image_url,
        c.latitude,
        c.longitude,
        c.created_at
      FROM convoyeurs c
      WHERE c.societe_id = ?
    `;

    const params = [societe_id];

    // --------------------------------------------------
    // Site sans block
    // --------------------------------------------------
    if (
      branch_id === undefined ||
      branch_id === null ||
      branch_id === 'null' ||
      branch_id === ''
    ) {
      query += ` AND c.branch_id IS NULL`;
    }

    // --------------------------------------------------
    // Convoyeurs d'un block
    // --------------------------------------------------
    else {
      const branchIdNumber = Number(branch_id);

      if (!Number.isInteger(branchIdNumber) || branchIdNumber <= 0) {
        return res.status(400).json({
          message: 'branch_id invalide.',
        });
      }

      query += ` AND c.branch_id = ?`;
      params.push(branchIdNumber);
    }

    query += ` ORDER BY c.nom ASC`;

    const [rows] = await pool.query(query, params);

    res.json(rows);
  } catch (error) {
    console.error('Erreur GET /api/convoyeurs :', error);

    res.status(500).json({
      message: 'Erreur lors du chargement des convoyeurs.',
    });
  }
});

// ======================================================
// GET - Récupérer un convoyeur par son ID
//
// Exemple :
// GET /api/convoyeurs/2
//
// Utilisé notamment par ReportsMenu.jsx pour récupérer
// les informations et la position GPS du convoyeur.
// ======================================================
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);

    // --------------------------------------------------
    // Validation ID
    // --------------------------------------------------
    if (!Number.isInteger(convoyeurId) || convoyeurId <= 0) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }

    // --------------------------------------------------
    // Récupérer le convoyeur
    // --------------------------------------------------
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

    // --------------------------------------------------
    // Convoyeur introuvable
    // --------------------------------------------------
    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Convoyeur introuvable.',
      });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(
      'Erreur GET /api/convoyeurs/:id :',
      error
    );

    res.status(500).json({
      message: 'Erreur lors de la récupération du convoyeur.',
    });
  }
});

// ======================================================
// POST - Ajouter un convoyeur
// Admin uniquement
// ======================================================
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const {
      societe_id,
      branch_id,
      nom,
      schema_image_url,
      qr_code_url,
      image_url,
    } = req.body;

    // --------------------------------------------------
    // Validation société
    // --------------------------------------------------
    if (!societe_id) {
      return res.status(400).json({
        message: 'societe_id est obligatoire.',
      });
    }

    // --------------------------------------------------
    // Validation nom
    // --------------------------------------------------
    if (!nom || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du convoyeur est obligatoire.',
      });
    }

    const societeIdNumber = Number(societe_id);

    if (!Number.isInteger(societeIdNumber) || societeIdNumber <= 0) {
      return res.status(400).json({
        message: 'societe_id invalide.',
      });
    }

    // --------------------------------------------------
    // branch_id peut être NULL
    //
    // NULL = convoyeur directement rattaché au site
    // ID   = convoyeur rattaché à un block
    // --------------------------------------------------
    let branchIdValue = null;

    if (
      branch_id !== undefined &&
      branch_id !== null &&
      branch_id !== '' &&
      branch_id !== 'null'
    ) {
      const branchIdNumber = Number(branch_id);

      if (!Number.isInteger(branchIdNumber) || branchIdNumber <= 0) {
        return res.status(400).json({
          message: 'branch_id invalide.',
        });
      }

      // ------------------------------------------------
      // Vérifier que le block appartient bien au site
      // ------------------------------------------------
      const [branchRows] = await pool.query(
        `
          SELECT id
          FROM branches
          WHERE id = ?
            AND societe_id = ?
          LIMIT 1
        `,
        [branchIdNumber, societeIdNumber]
      );

      if (branchRows.length === 0) {
        return res.status(400).json({
          message: 'Le block sélectionné n’appartient pas à ce site.',
        });
      }

      branchIdValue = branchIdNumber;
    }

    // --------------------------------------------------
    // Nettoyage des valeurs
    // --------------------------------------------------
    const convoyeurNom = nom.trim();

    const schemaUrl =
      schema_image_url && String(schema_image_url).trim()
        ? String(schema_image_url).trim()
        : null;

    const qrUrl =
      qr_code_url && String(qr_code_url).trim()
        ? String(qr_code_url).trim()
        : null;

    const imageUrl =
      image_url && String(image_url).trim()
        ? String(image_url).trim()
        : null;

    // --------------------------------------------------
    // INSERT
    // --------------------------------------------------
    const [result] = await pool.query(
      `
        INSERT INTO convoyeurs
        (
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
        societeIdNumber,
        branchIdValue,
        convoyeurNom,
        schemaUrl,
        qrUrl,
        imageUrl,
      ]
    );

    // --------------------------------------------------
    // Retourner le convoyeur créé
    // --------------------------------------------------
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
      [result.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Erreur POST /api/convoyeurs :', error);

    res.status(500).json({
      message: "Erreur lors de l'ajout du convoyeur.",
    });
  }
});

// ======================================================
// PUT - Modifier un convoyeur
// ======================================================
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { nom, schema_image_url, qr_code_url, image_url } = req.body;

    const convoyeurId = Number(req.params.id);

    if (!Number.isInteger(convoyeurId) || convoyeurId <= 0) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }

    if (!nom || !nom.trim()) {
      return res.status(400).json({
        message: 'Le nom du convoyeur est obligatoire.',
      });
    }

    // --------------------------------------------------
    // Vérifier existence
    // --------------------------------------------------
    const [existingRows] = await pool.query(
      `
        SELECT id, image_url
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

    const schemaUrl =
      schema_image_url && String(schema_image_url).trim()
        ? String(schema_image_url).trim()
        : null;

    const qrUrl =
      qr_code_url && String(qr_code_url).trim()
        ? String(qr_code_url).trim()
        : null;

    // image_url non envoyee => on garde l'image actuelle
    // image_url vide / null   => on retire l'image
    const imageUrl =
      image_url === undefined
        ? existingRows[0].image_url
        : image_url && String(image_url).trim()
          ? String(image_url).trim()
          : null;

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

    res.json(rows[0]);
  } catch (error) {
    console.error('Erreur PUT /api/convoyeurs/:id :', error);

    res.status(500).json({
      message: 'Erreur lors de la mise à jour du convoyeur.',
    });
  }
});

// ======================================================
// PUT - Enregistrer / mettre à jour la position GPS
// ======================================================
//
// Exemple :
// PUT /api/convoyeurs/15/location
//
// Body :
// {
//   "latitude": 33.5731104,
//   "longitude": -7.5898434
// }
// ======================================================
router.put('/:id/location', verifyToken, async (req, res) => {
  try {
    const convoyeurId = Number(req.params.id);
    const { latitude, longitude } = req.body;

    // --------------------------------------------------
    // Validation ID
    // --------------------------------------------------
    if (!Number.isInteger(convoyeurId) || convoyeurId <= 0) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }

    // --------------------------------------------------
    // Validation latitude
    // --------------------------------------------------
    const latitudeNumber = Number(latitude);

    if (
      !Number.isFinite(latitudeNumber) ||
      latitudeNumber < -90 ||
      latitudeNumber > 90
    ) {
      return res.status(400).json({
        message: 'Latitude invalide.',
      });
    }

    // --------------------------------------------------
    // Validation longitude
    // --------------------------------------------------
    const longitudeNumber = Number(longitude);

    if (
      !Number.isFinite(longitudeNumber) ||
      longitudeNumber < -180 ||
      longitudeNumber > 180
    ) {
      return res.status(400).json({
        message: 'Longitude invalide.',
      });
    }

    // --------------------------------------------------
    // Vérifier existence du convoyeur
    // --------------------------------------------------
    const [existingRows] = await pool.query(
      `
        SELECT id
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

    // --------------------------------------------------
    // Enregistrer la position
    // --------------------------------------------------
    await pool.query(
      `
        UPDATE convoyeurs
        SET
          latitude = ?,
          longitude = ?
        WHERE id = ?
      `,
      [
        latitudeNumber,
        longitudeNumber,
        convoyeurId,
      ]
    );

    // --------------------------------------------------
    // Retourner le convoyeur avec sa position
    // --------------------------------------------------
    const [rows] = await pool.query(
      `
        SELECT
          id,
          societe_id,
          branch_id,
          nom,
          schema_image_url,
          qr_code_url,
          latitude,
          longitude,
          created_at
        FROM convoyeurs
        WHERE id = ?
        LIMIT 1
      `,
      [convoyeurId]
    );

    res.json(rows[0]);
  } catch (error) {
    console.error(
      'Erreur PUT /api/convoyeurs/:id/location :',
      error
    );

    res.status(500).json({
      message: 'Erreur lors de l’enregistrement de la position.',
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

    if (!Number.isInteger(convoyeurId) || convoyeurId <= 0) {
      return res.status(400).json({
        message: 'ID du convoyeur invalide.',
      });
    }

    const [existingRows] = await pool.query(
      `
        SELECT id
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

    await pool.query(
      'DELETE FROM convoyeurs WHERE id = ?',
      [convoyeurId]
    );

    res.json({
      message: 'Convoyeur supprimé avec succès.',
    });
  } catch (error) {
    console.error('Erreur DELETE /api/convoyeurs/:id :', error);

    res.status(500).json({
      message: 'Erreur lors de la suppression du convoyeur.',
    });
  }
});

module.exports = router;