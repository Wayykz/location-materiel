import { api } from '../api/client.js';
import { StatusBadge } from '../components/generic/Badge.jsx';
import FormBuilder from '../components/generic/FormBuilder.jsx';
import { ROLES } from '../constants/users.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';
import { passwordRule } from './RegisterPage.jsx';

const PROFILE_FIELDS = [
  { name: 'firstName', label: 'Prénom', required: true, maxLength: 50 },
  { name: 'lastName', label: 'Nom', required: true, maxLength: 50 },
];

const PASSWORD_FIELDS = [
  { name: 'currentPassword', label: 'Mot de passe actuel', type: 'password', required: true, autoComplete: 'current-password' },
  { name: 'newPassword', label: 'Nouveau mot de passe', type: 'password', required: true, minLength: 8, validate: passwordRule, autoComplete: 'new-password' },
  {
    name: 'confirmPassword',
    label: 'Confirmation',
    type: 'password',
    required: true,
    exclude: true,
    validate: (value, values) => (value === values.newPassword ? null : 'Les mots de passe ne correspondent pas'),
  },
];

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const notify = useToast();

  const updateProfile = async (values) => {
    const updated = await api('/users/me', { method: 'PATCH', body: values });
    setUser(updated);
    notify('Profil mis à jour');
  };

  const updatePassword = async (values) => {
    await api('/users/me', { method: 'PATCH', body: values });
    notify('Mot de passe modifié');
  };

  return (
    <>
      <div className="page-header">
        <h1>Mon profil</h1>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Informations</h2>
          <dl className="details">
            <dt>E-mail</dt>
            <dd>{user.email}</dd>
            <dt>Rôle</dt>
            <dd><StatusBadge value={user.role} map={ROLES} /></dd>
            <dt>Membre depuis</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </dl>
          <FormBuilder fields={PROFILE_FIELDS} initialValues={user} onSubmit={updateProfile} />
        </section>

        <section className="card">
          <h2>Changer de mot de passe</h2>
          <FormBuilder fields={PASSWORD_FIELDS} onSubmit={updatePassword} submitLabel="Modifier" resetOnSuccess />
        </section>
      </div>
    </>
  );
}
