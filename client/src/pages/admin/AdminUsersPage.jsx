import { useState } from 'react';
import { api } from '../../api/client.js';
import { StatusBadge } from '../../components/generic/Badge.jsx';
import { useConfirm } from '../../components/generic/ConfirmModal.jsx';
import ResourceTable from '../../components/generic/ResourceTable.jsx';
import { ROLES, toOptions } from '../../constants/users.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, fullName } from '../../utils/format.js';

const COLUMNS = [
  { key: 'lastName', label: 'Nom', sortable: true, render: fullName },
  { key: 'email', label: 'E-mail', sortable: true },
  { key: 'role', label: 'Rôle', sortable: true, render: (u) => <StatusBadge value={u.role} map={ROLES} /> },
  { key: 'createdAt', label: 'Inscription', sortable: true, render: (u) => formatDate(u.createdAt) },
];

const FILTERS = [{ name: 'role', label: 'Rôle', options: toOptions(ROLES) }];

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const notify = useToast();
  const [refreshKey, setRefreshKey] = useState(0);

  const run = async (action, successMessage) => {
    try {
      await action();
      notify(successMessage);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleRole = async (user) => {
    const role = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const ok = await confirm({
      title: 'Changer le rôle',
      message: `Passer ${fullName(user)} en « ${ROLES[role].label} » ?`,
    });
    if (ok) {
      await run(() => api(`/users/${user.id}/role`, { method: 'PATCH', body: { role } }), 'Rôle modifié');
    }
  };

  const remove = async (user) => {
    const ok = await confirm({
      title: 'Supprimer le compte',
      message: `Supprimer définitivement le compte de ${fullName(user)} et ses réservations ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (ok) await run(() => api(`/users/${user.id}`, { method: 'DELETE' }), 'Compte supprimé');
  };

  return (
    <>
      <div className="page-header">
        <h1>Utilisateurs</h1>
      </div>
      <ResourceTable
        endpoint="/users"
        columns={COLUMNS}
        filters={FILTERS}
        refreshKey={refreshKey}
        searchPlaceholder="Rechercher un nom ou un e-mail…"
        actions={(user) =>
          user.id === me.id ? (
            <span className="muted">Vous</span>
          ) : (
            <>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleRole(user)}>
                {user.role === 'ADMIN' ? 'Rétrograder' : 'Promouvoir admin'}
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(user)}>
                Supprimer
              </button>
            </>
          )
        }
      />
    </>
  );
}
