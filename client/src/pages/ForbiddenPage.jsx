import { Link } from 'react-router-dom';

export default function ForbiddenPage() {
  return (
    <div className="empty-state">
      <p className="empty-code">403</p>
      <h1>Accès refusé</h1>
      <p className="muted">Cette page est réservée aux administrateurs.</p>
      <Link to="/" className="btn btn-primary">Retour à l’accueil</Link>
    </div>
  );
}
