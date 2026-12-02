import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { StatusBadge } from '../components/generic/Badge.jsx';
import { useConfirm } from '../components/generic/ConfirmModal.jsx';
import ResourceTable from '../components/generic/ResourceTable.jsx';
import { CANCELLABLE, RESERVATION_STATUSES } from '../constants/reservations.js';
import { toOptions } from '../constants/users.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatPrice } from '../utils/format.js';

const COLUMNS = [
  { key: 'equipment', label: 'Matériel', render: (r) => <Link to={`/materiel/${r.equipment.id}`}>{r.equipment.name}</Link> },
  { key: 'startDate', label: 'Période', sortable: true, render: (r) => `${formatDate(r.startDate)} → ${formatDate(r.endDate)}` },
  { key: 'totalPrice', label: 'Total', sortable: true, render: (r) => formatPrice(r.totalPrice) },
  { key: 'status', label: 'Statut', sortable: true, render: (r) => <StatusBadge value={r.status} map={RESERVATION_STATUSES} /> },
];

const FILTERS = [{ name: 'status', label: 'Statut', options: toOptions(RESERVATION_STATUSES) }];

export default function MyReservationsPage() {
  const confirm = useConfirm();
  const notify = useToast();
  const [refreshKey, setRefreshKey] = useState(0);

  const cancel = async (reservation) => {
    const ok = await confirm({
      title: 'Annuler la réservation',
      message: `Annuler votre réservation « ${reservation.equipment.name} » ?`,
      confirmLabel: 'Annuler la réservation',
      cancelLabel: 'Retour',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/reservations/${reservation.id}/cancel`, { method: 'PATCH' });
      notify('Réservation annulée');
      setRefreshKey((key) => key + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Mes réservations</h1>
        <Link to="/catalogue" className="btn btn-primary">+ Nouvelle réservation</Link>
      </div>
      <ResourceTable
        endpoint="/reservations"
        columns={COLUMNS}
        filters={FILTERS}
        refreshKey={refreshKey}
        searchPlaceholder="Rechercher un matériel…"
        emptyMessage="Vous n’avez encore aucune réservation"
        actions={(reservation) => (
          <>
            <Link to={`/reservations/${reservation.id}`} className="btn btn-ghost btn-sm">Détail</Link>
            {CANCELLABLE.includes(reservation.status) && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => cancel(reservation)}>
                Annuler
              </button>
            )}
          </>
        )}
      />
    </>
  );
}
