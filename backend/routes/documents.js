const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

// ============================================================
// DOSSIER DE STOCKAGE
// ============================================================

const documentsFolder = path.join(
  __dirname,
  '..',
  'uploads',
  'documents'
);

if (!fs.existsSync(documentsFolder)) {
  fs.mkdirSync(documentsFolder, {
    recursive: true
  });
}

// ============================================================
// TYPES AUTORISÉS
// ============================================================

const allowedMimeTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

// ============================================================
// MULTER
// ============================================================

const storage = multer.diskStorage({

  destination: (req, file, cb) => {
    cb(null, documentsFolder);
  },

  filename: (req, file, cb) => {

    const extension = path.extname(
      file.originalname
    );

    const uniqueName =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

    cb(null, uniqueName);
  }

});

const fileFilter = (req, file, cb) => {

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new Error('FORMAT_NON_AUTORISE')
    );
  }

  cb(null, true);
};

const upload = multer({

  storage,

  fileFilter,

  limits: {
    fileSize: 200 * 1024 * 1024
  }

});

// ============================================================
// GET — TOUS LES DOCUMENTS
// ============================================================

router.get('/', verifyToken, async (req, res) => {

  try {

    const [rows] = await db.query(`
      SELECT
        id,
        nom,
        fichier_url,
        type,
        taille,
        created_by,
        created_at
      FROM documents
      ORDER BY created_at DESC
    `);

    res.json(rows);

  } catch (error) {

    console.error(
      'Erreur récupération documents :',
      error
    );

    res.status(500).json({
      message: 'Erreur lors de la récupération des documents.'
    });

  }

});

// ============================================================
// POST — AJOUTER PLUSIEURS DOCUMENTS
// ============================================================

router.post(
  '/',
  verifyToken,
  (req, res) => {

    upload.array('files', 30)(
      req,
      res,
      async (err) => {

        if (err) {

          if (err.message === 'FORMAT_NON_AUTORISE') {

            return res.status(400).json({
              message:
                'Format de fichier non pris en charge.'
            });

          }

          if (err.code === 'LIMIT_FILE_SIZE') {

            return res.status(400).json({
              message:
                'Un fichier dépasse la taille maximale autorisée de 200 Mo.'
            });

          }

          console.error(
            'Erreur upload documents :',
            err
          );

          return res.status(500).json({
            message:
              "Erreur lors de l'envoi des fichiers."
          });

        }

        try {

          if (!req.files || req.files.length === 0) {

            return res.status(400).json({
              message:
                'Aucun fichier reçu.'
            });

          }

          const createdBy =
            req.user?.id || null;

          const documents = [];

          for (const file of req.files) {

            const fileUrl =
              `/uploads/documents/${file.filename}`;

            const [result] = await db.query(
              `
                INSERT INTO documents
                (
                  nom,
                  fichier_url,
                  type,
                  taille,
                  created_by
                )
                VALUES (?, ?, ?, ?, ?)
              `,
              [
                file.originalname,
                fileUrl,
                file.mimetype,
                file.size,
                createdBy
              ]
            );

            documents.push({
              id: result.insertId,
              nom: file.originalname,
              fichier_url: fileUrl,
              type: file.mimetype,
              taille: file.size,
              created_by: createdBy
            });

          }

          res.status(201).json({
            message:
              'Documents ajoutés avec succès.',
            documents
          });

        } catch (error) {

          console.error(
            'Erreur enregistrement documents :',
            error
          );

          // Si l'enregistrement DB échoue,
          // supprimer les fichiers déjà uploadés.
          if (req.files) {

            for (const file of req.files) {

              try {

                if (fs.existsSync(file.path)) {
                  fs.unlinkSync(file.path);
                }

              } catch (deleteError) {

                console.error(
                  'Erreur suppression fichier :',
                  deleteError
                );

              }

            }

          }

          res.status(500).json({
            message:
              "Erreur lors de l'enregistrement des documents."
          });

        }

      }
    );

  }
);

// ============================================================
// DELETE — SUPPRIMER UN DOCUMENT
// ============================================================

router.delete(
  '/:id',
  verifyToken,
  async (req, res) => {

    try {

      // --------------------------------------------------------
      // Vérifier que l'utilisateur est admin
      // --------------------------------------------------------

      if (req.user?.role !== 'admin') {

        return res.status(403).json({
          message:
            'Accès réservé aux administrateurs.'
        });

      }

      const documentId =
        Number(req.params.id);

      if (!documentId) {

        return res.status(400).json({
          message:
            'Identifiant du document invalide.'
        });

      }

      // --------------------------------------------------------
      // Récupérer le document
      // --------------------------------------------------------

      const [rows] = await db.query(
        `
          SELECT
            id,
            fichier_url
          FROM documents
          WHERE id = ?
          LIMIT 1
        `,
        [documentId]
      );

      if (rows.length === 0) {

        return res.status(404).json({
          message:
            'Document introuvable.'
        });

      }

      const document =
        rows[0];

      // --------------------------------------------------------
      // Supprimer le fichier physique
      // --------------------------------------------------------

      if (document.fichier_url) {

        const relativePath =
          document.fichier_url.replace(
            /^\/uploads\//,
            ''
          );

        const filePath =
          path.join(
            __dirname,
            '..',
            'uploads',
            relativePath
          );

        if (fs.existsSync(filePath)) {

          fs.unlinkSync(filePath);

        }

      }

      // --------------------------------------------------------
      // Supprimer de la base de données
      // --------------------------------------------------------

      await db.query(
        `
          DELETE FROM documents
          WHERE id = ?
        `,
        [documentId]
      );

      res.json({
        message:
          'Document supprimé avec succès.'
      });

    } catch (error) {

      console.error(
        'Erreur suppression document :',
        error
      );

      res.status(500).json({
        message:
          'Erreur lors de la suppression du document.'
      });

    }

  }
);

module.exports = router;