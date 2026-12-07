const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// ======================================================
// MIDDLEWARES
// ======================================================

app.use(cors());

app.use(express.json());

app.use(express.urlencoded({
  extended: true
}));

// ======================================================
// FICHIERS UPLOADÉS
// Images, vidéos, PDF, documents...
// ======================================================

app.use(
  '/uploads',
  express.static(
    path.join(__dirname, 'uploads')
  )
);

// ======================================================
// ROUTES
// ======================================================

const authRoutes = require('./routes/auth');
const societesRoutes = require('./routes/societes');
const branchesRoutes = require('./routes/branches');
const convoyeursRoutes = require('./routes/convoyeurs');
const rapportsRoutes = require('./routes/rapports');
const uploadRoutes = require('./routes/upload');
const documentsRoutes = require('./routes/documents');

// ======================================================
// API ROUTES
// ======================================================

app.use(
  '/api/auth',
  authRoutes
);

app.use(
  '/api/societes',
  societesRoutes
);

app.use(
  '/api/branches',
  branchesRoutes
);

app.use(
  '/api/convoyeurs',
  convoyeursRoutes
);

app.use(
  '/api/rapports',
  rapportsRoutes
);

// Upload utilisé par les rapports
app.use(
  '/api/upload',
  uploadRoutes
);

// Upload / gestion de la bibliothèque globale Documents
app.use(
  '/api/documents',
  documentsRoutes
);

// ======================================================
// TEST ROUTE
// ======================================================

app.get('/', (req, res) => {

  res.json({
    message:
      'HOSCH Backend API fonctionne correctement'
  });

});

// ======================================================
// SERVER
// ======================================================

const PORT =
  process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );

});