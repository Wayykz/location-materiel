import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
  { title: 'Choisissez', text: 'Parcourez le catalogue et consultez les disponibilités.' },
  { title: 'Réservez', text: 'Indiquez vos dates : la demande est validée par l’équipe.' },
  { title: 'Récupérez', text: 'Le matériel vous est remis, puis vous le rendez à la date prévue.' },
];

export default function HomePage() {
  const { user, isAdmin } = useAuth();

  return (
    <>
      <section className="hero">
        <h1>Louez le matériel dont vous avez besoin</h1>
        <p>Audio, vidéo, informatique, outillage… réservez en quelques clics et suivez vos locations.</p>
        <div className="hero-actions">
          <Link to="/catalogue" className="btn btn-primary btn-lg">Voir le catalogue</Link>
          {!user && <Link to="/inscription" className="btn btn-ghost btn-lg">Créer un compte</Link>}
          {user && !isAdmin && <Link to="/mes-reservations" className="btn btn-ghost btn-lg">Mes réservations</Link>}
          {isAdmin && <Link to="/admin/reservations" className="btn btn-ghost btn-lg">Gérer les réservations</Link>}
          {isAdmin && <Link to="/admin/materiel" className="btn btn-ghost btn-lg">Gérer le matériel</Link>}
        </div>
      </section>

      <section className="steps">
        {STEPS.map((step, index) => (
          <article key={step.title} className="card step">
            <span className="step-number">{index + 1}</span>
            <h2>{step.title}</h2>
            <p className="muted">{step.text}</p>
          </article>
        ))}
      </section>
    </>
  );
}
