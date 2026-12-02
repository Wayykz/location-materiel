import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminEquipmentsPage from './pages/admin/AdminEquipmentsPage.jsx';
import AdminReservationsPage from './pages/admin/AdminReservationsPage.jsx';
import AdminUsageLogsPage from './pages/admin/AdminUsageLogsPage.jsx';
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import EquipmentDetailPage from './pages/EquipmentDetailPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MyReservationsPage from './pages/MyReservationsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ReservationDetailPage from './pages/ReservationDetailPage.jsx';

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
          <Route path="/catalogue" element={<CatalogPage />} />
          <Route path="/materiel/:id" element={<EquipmentDetailPage />} />

          {/* Utilisateur connecté */}
          <Route path="/profil" element={userOnly(<ProfilePage />)} />
          <Route path="/mes-reservations" element={userOnly(<MyReservationsPage />)} />
          <Route path="/reservations/:id" element={userOnly(<ReservationDetailPage />)} />

          {/* Administrateur */}
          <Route path="/admin/reservations" element={adminOnly(<AdminReservationsPage />)} />
          <Route path="/admin/materiel" element={adminOnly(<AdminEquipmentsPage />)} />
          <Route path="/admin/categories" element={adminOnly(<AdminCategoriesPage />)} />
          <Route path="/admin/suivi" element={adminOnly(<AdminUsageLogsPage />)} />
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
