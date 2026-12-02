import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ForbiddenPage from '../pages/ForbiddenPage.jsx';
import Loader from './Loader.jsx';

/**
 * Protège une page côté interface. La vraie sécurité est assurée par l'API :
 * ce composant évite seulement d'afficher des écrans inutilisables.
 */
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <ForbiddenPage />;

  return children;
}
