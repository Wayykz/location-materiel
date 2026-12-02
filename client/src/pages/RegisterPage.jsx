import { Link, useNavigate } from 'react-router-dom';
import FormBuilder from '../components/generic/FormBuilder.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export const passwordRule = (value) =>
  /[A-Za-z]/.test(value) && /\d/.test(value) ? null : 'Au moins une lettre et un chiffre';

const FIELDS = [
  { name: 'firstName', label: 'Prénom', required: true, maxLength: 50, autoComplete: 'given-name' },
  { name: 'lastName', label: 'Nom', required: true, maxLength: 50, autoComplete: 'family-name' },
  { name: 'email', label: 'E-mail', type: 'email', required: true, autoComplete: 'email' },
  {
    name: 'password',
    label: 'Mot de passe',
    type: 'password',
    required: true,
    minLength: 8,
    help: '8 caractères minimum, avec au moins une lettre et un chiffre',
    validate: passwordRule,
    autoComplete: 'new-password',
  },
  {
    name: 'confirmPassword',
    label: 'Confirmation du mot de passe',
    type: 'password',
    required: true,
    exclude: true,
    validate: (value, values) => (value === values.password ? null : 'Les mots de passe ne correspondent pas'),
    autoComplete: 'new-password',
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    await register(values);
    notify('Compte créé, bienvenue !');
    navigate('/catalogue');
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Créer un compte</h1>
        <FormBuilder fields={FIELDS} onSubmit={handleSubmit} submitLabel="Créer mon compte" />
        <p className="muted auth-switch">
          Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
