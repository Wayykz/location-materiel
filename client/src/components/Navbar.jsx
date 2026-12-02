import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROLES } from '../constants/users.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from './generic/Badge.jsx';

const PUBLIC_LINKS = [{ to: '/catalogue', label: 'Catalogue' }];

const USER_LINKS = [{ to: '/mes-reservations', label: 'Mes réservations' }];

const ADMIN_LINKS = [
  { to: '/admin/reservations', label: 'Réservations' },
  { to: '/admin/materiel', label: 'Matériel' },
  { to: '/admin/categories', label: 'Catégories' },
  { to: '/admin/suivi', label: 'Suivi d’usage' },
  { to: '/admin/utilisateurs', label: 'Utilisateurs' },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  const link = ({ to, label }) => (
    <NavLink key={to} to={to} onClick={close} className="nav-link">
      {label}
    </NavLink>
  );

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-logo">L</span> LocaMat
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          ☰
        </button>

        <nav className={`nav ${open ? 'nav-open' : ''}`}>
          <div className="nav-links">
            {PUBLIC_LINKS.map(link)}
            {user && USER_LINKS.map(link)}
            {isAdmin && (
              <div className="nav-admin">
                <span className="nav-admin-label">Admin</span>
                {ADMIN_LINKS.map(link)}
              </div>
            )}
          </div>

          <div className="nav-user">
            {user ? (
              <>
                <NavLink to="/profil" onClick={close} className="nav-link nav-profile">
                  {user.firstName} <StatusBadge value={user.role} map={ROLES} />
                </NavLink>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                {link({ to: '/connexion', label: 'Connexion' })}
                <Link to="/inscription" onClick={close} className="btn btn-primary btn-sm">
                  Créer un compte
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
