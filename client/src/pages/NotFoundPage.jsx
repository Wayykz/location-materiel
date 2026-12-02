import { Link } from 'react-router-dom';

export default function NotFoundPage({ message = 'La page demandée n’existe pas.' }) {
  return (
    <div className="empty-state">
      <p className="empty-code">404</p>
      <h1>Introuvable</h1>
      <p className="muted">{message}</p>
      <Link to="/" className="btn btn-primary">Retour à l’accueil</Link>
    </div>
  );
}
