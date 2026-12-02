import { Link, useLocation, useNavigate } from 'react-router-dom';
import FormBuilder from '../components/generic/FormBuilder.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const FIELDS = [
  { name: 'email', label: 'E-mail', type: 'email', required: true, autoComplete: 'email' },
  { name: 'password', label: 'Mot de passe', type: 'password', required: true, autoComplete: 'current-password' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (values) => {
    const user = await login(values);
    notify(`Bienvenue ${user.firstName} !`);
    navigate(location.state?.from ?? '/', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Connexion</h1>
        <FormBuilder fields={FIELDS} onSubmit={handleSubmit} submitLabel="Se connecter" />
        <p className="muted auth-switch">
          Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
        </p>

        {import.meta.env.DEV && (
          <div className="demo-accounts">
            <strong>Comptes de démonstration</strong>
            <ul>
              <li>Admin : admin@location.fr / Admin123!</li>
              <li>Utilisateur : alice@location.fr / User1234!</li>
              <li>Utilisateur : bob@location.fr / User1234!</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
