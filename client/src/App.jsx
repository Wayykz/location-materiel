import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

const userOnly = (page) => <ProtectedRoute>{page}</ProtectedRoute>;
const adminOnly = (page) => <ProtectedRoute role="ADMIN">{page}</ProtectedRoute>;

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container main">
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/inscription" element={<RegisterPage />} />

          {/* Utilisateur connecté */}
          <Route path="/profil" element={userOnly(<ProfilePage />)} />

          {/* Administrateur */}
          <Route path="/admin/utilisateurs" element={adminOnly(<AdminUsersPage />)} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container">LocaMat — projet de location de matériel</div>
      </footer>
    </>
  );
}
