import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import Bienvenue from './pages/Bienvenue';
import Login from './pages/login';
import Register from './pages/register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

import Sites from './pages/Sites';
import Documents from './pages/Documents';

import NodeMenu from './pages/NodeMenu';
import Explorer from './pages/Explorer';
import Convoyeurs from './pages/Convoyeurs';
import ReportsMenu from './pages/ReportsMenu';
import RapportForm from './pages/RapportForm';
import Archives from './pages/Archives';

import NavigationMenu from './components/NavigationMenu';

function App() {
  return (
    <BrowserRouter>

      {/* ======================================================
          GLOBAL NAVIGATION
          يظهر في جميع صفحات التطبيق ما عدا صفحات الدخول
      ====================================================== */}
      <NavigationMenu />

      <Routes>

        {/* ==========================================
            AUTHENTIFICATION
        ========================================== */}

        <Route
          path="/"
          element={<Bienvenue />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        {/* ==========================================
            DASHBOARD
        ========================================== */}

        <Route
          path="/dashboard"
          element={<Sites />}
        />

        {/* ==========================================
            DOCUMENTS
            Interface indépendante des sites
        ========================================== */}

        <Route
          path="/documents"
          element={<Documents />}
        />

        {/* ==========================================
            NODE MENU
            Site / Block / Sous-block / etc.
        ========================================== */}

        <Route
          path="/sites/:siteId/node"
          element={<NodeMenu />}
        />

        <Route
          path="/sites/:siteId/node/*"
          element={<NodeMenu />}
        />

        {/* ==========================================
            EXPLORER DES BLOCKS
        ========================================== */}

        <Route
          path="/sites/:siteId/blocks"
          element={<Explorer />}
        />

        <Route
          path="/sites/:siteId/blocks/*"
          element={<Explorer />}
        />

        {/* ==========================================
            CONVOYEURS
        ========================================== */}

        <Route
          path="/sites/:siteId/convoyeurs"
          element={<Convoyeurs />}
        />

        <Route
          path="/sites/:siteId/convoyeurs/*"
          element={<Convoyeurs />}
        />

        {/* ==========================================
            ARCHIVES DES RAPPORTS
        ========================================== */}

        <Route
          path="/sites/:siteId/archives"
          element={<Archives />}
        />

        <Route
          path="/sites/:siteId/archives/*"
          element={<Archives />}
        />

        {/* ==========================================
            RAPPORTS D'UN CONVOYEUR
        ========================================== */}

        <Route
          path="/sites/:siteId/convoyeur/:convoyeurId/reports"
          element={<ReportsMenu />}
        />

        {/* ==========================================
            FORMULAIRE D'UN RAPPORT
        ========================================== */}

        <Route
          path="/sites/:siteId/convoyeur/:convoyeurId/rapport/:type"
          element={<RapportForm />}
        />

        {/* ==========================================
            ROUTES RAPPORTS ANCIENNES
        ========================================== */}

        <Route
          path="/sites/:siteId/reports"
          element={<ReportsMenu />}
        />

        <Route
          path="/sites/:siteId/reports/*"
          element={<ReportsMenu />}
        />

        <Route
          path="/sites/:siteId/rapport/:type"
          element={<RapportForm />}
        />

        <Route
          path="/sites/:siteId/rapport/:type/*"
          element={<RapportForm />}
        />

        {/* ==========================================
            ROUTE INCONNUE
        ========================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;