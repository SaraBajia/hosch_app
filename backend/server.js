const express = require('express');
const cors = require('cors');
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
// ROUTES
// ======================================================
const authRoutes = require('./routes/auth');
const societesRoutes = require('./routes/societes');
const branchesRoutes = require('./routes/branches');
const convoyeursRoutes = require('./routes/convoyeurs');
app.use('/api/auth', authRoutes);
app.use('/api/societes', societesRoutes);
app.use('/api/branches', branchesRoutes);
app.use('/api/convoyeurs', convoyeursRoutes);
// ======================================================
// TEST ROUTE
// ======================================================
app.get('/', (req, res) => {
  res.json({
    message: 'HOSCH Backend API fonctionne correctement'
  });
});
// ======================================================
// SERVER
// ======================================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});