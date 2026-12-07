const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const db = require('../config/db');
const { verifyToken } = require('../middleware/auth');

const documentsFolder = path.join(__dirname, '..', 'uploads', 'documents');

if (!fs.existsSync(documentsFolder)) {
  fs.mkdirSync(documentsFolder, { recursive: true });
}

// Types autorisés : PDF, images, Word, Excel
const MIME_BY_EXTENSION = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

const allowedExtensions = Object.keys(MIME_BY_EXTENSION);

const allowedMimeTypes = [
  ...new Set(Object.values(MIME_BY_EXTENSION)),
  'application/x-msexcel',
  'application/excel',
  'application/msword'
];

// Multer lit les noms en latin1 : on reconvertit en UTF-8 (é, à, ç...)
const fixFileName = (name) => {
  try {
    return Buffer.from(name, 'latin1').toString('utf8');
  } catch (error) {
    return name;
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, documentsFolder);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const extensionOk = allowedExtensions.includes(extension);

  // Windows envoie parfois "application/octet-stream" pour Word / Excel
  const mimeOk =
    allowedMimeTypes.includes(file.mimetype) ||
    file.mimetype === 'application/octet-stream' ||
    !file.mimetype;

  if (!extensionOk || !mimeOk) {
    return cb(new Error('FORMAT_NON_AUTORISE'));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 200 * 1024 * 1024 }
});

// ------------------------------------------------------------
// OUTILS
// ------------------------------------------------------------

const removePhysicalFile = (fileUrl) => {
  if (!fileUrl) return;

  try {
    const uploadsRoot = path.join(__dirname, '..', 'uploads');
    const relativePath = fileUrl.replace(/^\/uploads\//, '');
    const filePath = path.join(uploadsRoot, relativePath);

    if (!filePath.startsWith(uploadsRoot)) return;

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error('Erreur suppression fichier :', error);
  }
};

// Retourne l'id du dossier, null si absent, NaN si invalide
const parseFolderId = (value) => {
  if (value === undefined || value === null || value === '' || value === 'null') {
    return null;
  }
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : NaN;
};

const folderExists = async (folderId) => {
  const [rows] = await db.query(
    'SELECT id FROM document_folders WHERE id = ? LIMIT 1',
    [folderId]
  );
  return rows.length > 0;
};

// ------------------------------------------------------------
// GET — tous les documents
// ------------------------------------------------------------

router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, nom, fichier_url, type, taille, folder_id, created_by, created_at
      FROM documents
      ORDER BY created_at DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Erreur récupération documents :', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des documents.' });
  }
});

// ------------------------------------------------------------
// GET — tous les dossiers
// ------------------------------------------------------------

router.get('/folders', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, nom, parent_id, created_by, created_at
      FROM document_folders
      ORDER BY nom ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Erreur récupération dossiers :', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des dossiers.' });
  }
});

// ------------------------------------------------------------
// POST — créer un dossier  { nom, parent_id }
// ------------------------------------------------------------

router.post('/folders', verifyToken, async (req, res) => {
  try {
    const nom = String(req.body?.nom || '').trim();

    if (!nom) {
      return res.status(400).json({ message: 'Le nom du dossier est obligatoire.' });
    }

    if (nom.length > 150) {
      return res.status(400).json({
        message: 'Le nom du dossier est trop long (150 caractères maximum).'
      });
    }

    const parentId = parseFolderId(req.body?.parent_id);

    if (Number.isNaN(parentId)) {
      return res.status(400).json({ message: 'Dossier parent invalide.' });
    }

    if (parentId !== null && !(await folderExists(parentId))) {
      return res.status(404).json({ message: 'Dossier parent introuvable.' });
    }

    const [duplicates] = await db.query(
      `SELECT id FROM document_folders WHERE nom = ? AND (parent_id <=> ?) LIMIT 1`,
      [nom, parentId]
    );

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Un dossier portant ce nom existe déjà à cet endroit.'
      });
    }

    const createdBy = req.user?.id || null;

    const [result] = await db.query(
      `INSERT INTO document_folders (nom, parent_id, created_by) VALUES (?, ?, ?)`,
      [nom, parentId, createdBy]
    );

    res.status(201).json({
      message: 'Dossier créé avec succès.',
      folder: {
        id: result.insertId,
        nom,
        parent_id: parentId,
        created_by: createdBy,
        created_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Erreur création dossier :', error);
    res.status(500).json({ message: 'Erreur lors de la création du dossier.' });
  }
});

// ------------------------------------------------------------
// PUT — renommer un dossier  { nom }
// ------------------------------------------------------------

router.put('/folders/:id', verifyToken, async (req, res) => {
  try {
    const folderId = Number(req.params.id);

    if (!folderId) {
      return res.status(400).json({ message: 'Identifiant du dossier invalide.' });
    }

    const nom = String(req.body?.nom || '').trim();

    if (!nom) {
      return res.status(400).json({ message: 'Le nom du dossier est obligatoire.' });
    }

    if (nom.length > 150) {
      return res.status(400).json({
        message: 'Le nom du dossier est trop long (150 caractères maximum).'
      });
    }

    const [rows] = await db.query(
      'SELECT id, parent_id FROM document_folders WHERE id = ? LIMIT 1',
      [folderId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Dossier introuvable.' });
    }

    const [duplicates] = await db.query(
      `SELECT id FROM document_folders
       WHERE nom = ? AND (parent_id <=> ?) AND id <> ? LIMIT 1`,
      [nom, rows[0].parent_id, folderId]
    );

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Un dossier portant ce nom existe déjà à cet endroit.'
      });
    }

    await db.query('UPDATE document_folders SET nom = ? WHERE id = ?', [nom, folderId]);

    res.json({
      message: 'Dossier renommé avec succès.',
      folder: { id: folderId, nom }
    });
  } catch (error) {
    console.error('Erreur renommage dossier :', error);
    res.status(500).json({ message: 'Erreur lors du renommage du dossier.' });
  }
});

// ------------------------------------------------------------
// DELETE — supprimer un dossier (admin) + sous-dossiers + fichiers
// ------------------------------------------------------------

router.delete('/folders/:id', verifyToken, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
    }

    const folderId = Number(req.params.id);

    if (!folderId) {
      return res.status(400).json({ message: 'Identifiant du dossier invalide.' });
    }

    const [allFolders] = await db.query('SELECT id, parent_id FROM document_folders');

    if (!allFolders.some((folder) => folder.id === folderId)) {
      return res.status(404).json({ message: 'Dossier introuvable.' });
    }

    const idsToDelete = [folderId];

    for (let i = 0; i < idsToDelete.length; i += 1) {
      allFolders
        .filter((folder) => folder.parent_id === idsToDelete[i])
        .forEach((folder) => idsToDelete.push(folder.id));
    }

    const [files] = await db.query(
      'SELECT fichier_url FROM documents WHERE folder_id IN (?)',
      [idsToDelete]
    );

    files.forEach((file) => removePhysicalFile(file.fichier_url));

    await db.query('DELETE FROM documents WHERE folder_id IN (?)', [idsToDelete]);
    await db.query('DELETE FROM document_folders WHERE id IN (?)', [idsToDelete]);

    res.json({ message: 'Dossier supprimé avec succès.' });
  } catch (error) {
    console.error('Erreur suppression dossier :', error);
    res.status(500).json({ message: 'Erreur lors de la suppression du dossier.' });
  }
});

// ------------------------------------------------------------
// POST — ajouter plusieurs documents
// FormData : files (plusieurs) + folder_id (optionnel)
// ------------------------------------------------------------

router.post('/', verifyToken, (req, res) => {
  upload.array('files', 30)(req, res, async (err) => {
    if (err) {
      if (err.message === 'FORMAT_NON_AUTORISE') {
        return res.status(400).json({
          message:
            'Format de fichier non pris en charge. Formats autorisés : PDF, Word, Excel, JPG, PNG et WEBP.'
        });
      }

      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          message: 'Un fichier dépasse la taille maximale autorisée de 200 Mo.'
        });
      }

      console.error('Erreur upload documents :', err);

      return res.status(500).json({ message: "Erreur lors de l'envoi des fichiers." });
    }

    const deleteUploadedFiles = () => {
      if (!req.files) return;

      for (const file of req.files) {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        } catch (deleteError) {
          console.error('Erreur suppression fichier :', deleteError);
        }
      }
    };

    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: 'Aucun fichier reçu.' });
      }

      const folderId = parseFolderId(req.body?.folder_id);

      if (Number.isNaN(folderId)) {
        deleteUploadedFiles();
        return res.status(400).json({ message: 'Dossier invalide.' });
      }

      if (folderId !== null && !(await folderExists(folderId))) {
        deleteUploadedFiles();
        return res.status(404).json({ message: 'Dossier introuvable.' });
      }

      const createdBy = req.user?.id || null;
      const documents = [];

      for (const file of req.files) {
        const originalName = fixFileName(file.originalname);
        const extension = path.extname(originalName).toLowerCase();
        const fileUrl = `/uploads/documents/${file.filename}`;

        const fileType =
          file.mimetype && file.mimetype !== 'application/octet-stream'
            ? file.mimetype
            : MIME_BY_EXTENSION[extension] || 'application/octet-stream';

        const [result] = await db.query(
          `INSERT INTO documents
           (nom, fichier_url, type, taille, folder_id, created_by)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [originalName, fileUrl, fileType, file.size, folderId, createdBy]
        );

        documents.push({
          id: result.insertId,
          nom: originalName,
          fichier_url: fileUrl,
          type: fileType,
          taille: file.size,
          folder_id: folderId,
          created_by: createdBy,
          created_at: new Date().toISOString()
        });
      }

      res.status(201).json({
        message: 'Documents ajoutés avec succès.',
        documents
      });
    } catch (error) {
      console.error('Erreur enregistrement documents :', error);
      deleteUploadedFiles();
      res.status(500).json({ message: "Erreur lors de l'enregistrement des documents." });
    }
  });
});

// ------------------------------------------------------------
// DELETE — supprimer un document (admin)
// ------------------------------------------------------------

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
    }

    const documentId = Number(req.params.id);

    if (!documentId) {
      return res.status(400).json({ message: 'Identifiant du document invalide.' });
    }

    const [rows] = await db.query(
      'SELECT id, fichier_url FROM documents WHERE id = ? LIMIT 1',
      [documentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Document introuvable.' });
    }

    removePhysicalFile(rows[0].fichier_url);

    await db.query('DELETE FROM documents WHERE id = ?', [documentId]);

    res.json({ message: 'Document supprimé avec succès.' });
  } catch (error) {
    console.error('Erreur suppression document :', error);
    res.status(500).json({ message: 'Erreur lors de la suppression du document.' });
  }
});

module.exports = router;