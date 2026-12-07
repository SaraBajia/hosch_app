const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { verifyToken } = require('../middleware/auth');
// ======================================================
// Configuration des types de fichiers
// ======================================================
const KIND_CONFIG = {
  autorisation: {
    folder: 'autorisations',
    mimePrefix: 'image/',
  },
  photo: {
    folder: 'photos',
    mimePrefix: 'image/',
  },
  // Images de fond des cartes (site / block / convoyeur)
  image: {
    folder: 'images',
    mimePrefix: 'image/',
  },
  video: {
    folder: 'videos',
    mimePrefix: 'video/',
  },
  pdf: {
    folder: 'pdf',
    mimePrefix: 'application/pdf',
  },
};
// ======================================================
// Storage
// ======================================================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const kind = req.body.kind || req.query.kind;
    const config = KIND_CONFIG[kind];
    if (!config) {
      return cb(
        new Error('INVALID_KIND')
      );
    }
    const uploadFolder = path.join(
      __dirname,
      '..',
      'uploads',
      config.folder
    );
    // Créer automatiquement le dossier
    if (!fs.existsSync(uploadFolder)) {
      fs.mkdirSync(
        uploadFolder,
        {
          recursive: true,
        }
      );
    }
    cb(null, uploadFolder);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      `${Date.now()}-` +
      `${Math.round(
        Math.random() * 1e9
      )}` +
      `${path.extname(
        file.originalname
      )}`;
    cb(
      null,
      uniqueName
    );
  },
});
// ======================================================
// Vérification du type
// ======================================================
const fileFilter = (
  req,
  file,
  cb
) => {
  const kind = req.body.kind || req.query.kind;
  const config =
    KIND_CONFIG[kind];
  if (!config) {
    return cb(
      new Error('INVALID_KIND')
    );
  }
  const matches =
    config.mimePrefix ===
    'application/pdf'
      ? file.mimetype ===
        'application/pdf'
      : file.mimetype.startsWith(
          config.mimePrefix
        );
  if (!matches) {
    return cb(
      new Error('WRONG_TYPE')
    );
  }
  cb(null, true);
};
// ======================================================
// Multer
// ======================================================
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize:
      200 * 1024 * 1024,
  },
});
// ======================================================
// POST /api/upload
//
// FormData :
// file = fichier
// kind = autorisation | photo | image | video | pdf
// ======================================================
router.post(
  '/',
  verifyToken,
  (req, res) => {
    upload.single('file')(
      req,
      res,
      (err) => {
        // ----------------------------------------------
        // Erreurs personnalisées
        // ----------------------------------------------
        if (err) {
          if (
            err.message ===
            'INVALID_KIND'
          ) {
            return res.status(400).json({
              message:
                'Type de fichier non spécifié.',
            });
          }
          if (
            err.message ===
            'WRONG_TYPE'
          ) {
            return res.status(400).json({
              message:
                'Format de fichier non pris en charge.',
            });
          }
          if (
            err.code ===
            'LIMIT_FILE_SIZE'
          ) {
            return res.status(400).json({
              message:
                'Ce fichier est trop volumineux.',
            });
          }
          console.error(
            'Erreur upload :',
            err
          );
          return res.status(500).json({
            message:
              "Erreur lors de l'envoi du fichier.",
          });
        }
        // ----------------------------------------------
        // Aucun fichier
        // ----------------------------------------------
        if (!req.file) {
          return res.status(400).json({
            message:
              'Aucun fichier reçu.',
          });
        }
        // ----------------------------------------------
        // Configuration
        // ----------------------------------------------
        const config =
          KIND_CONFIG[
            req.body.kind || req.query.kind
          ];
        // ----------------------------------------------
        // Réponse
        // ----------------------------------------------
        res.status(201).json({
          url:
            `/uploads/${config.folder}/${req.file.filename}`,
          name:
            req.file.originalname,
          size:
            req.file.size,
        });
      }
    );
  }
);
module.exports = router;