import { useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/generic/Badge.jsx';
import ResourceTable from '../../components/generic/ResourceTable.jsx';
import ReservationAdminActions from '../../components/ReservationAdminActions.jsx';
import { RESERVATION_STATUSES } from '../../constants/reservations.js';
import { toOptions } from '../../constants/users.js';
import { formatDate, formatPrice, fullName } from '../../utils/format.js';

const COLUMNS = [
  { key: 'id', label: 'N°', render: (r) => <Link to={`/reservations/${r.id}`}>#{r.id}</Link> },
  {
    key: 'user',
    label: 'Emprunteur',
    render: (r) => (
      <>
        {fullName(r.user)}
        <div className="muted small">{r.user.email}</div>
      </>
    ),
  },
  { key: 'equipment', label: 'Matériel', render: (r) => r.equipment.name },
  { key: 'startDate', label: 'Période', sortable: true, render: (r) => `${formatDate(r.startDate)} → ${formatDate(r.endDate)}` },
  { key: 'totalPrice', label: 'Total', sortable: true, render: (r) => formatPrice(r.totalPrice) },
  { key: 'status', label: 'Statut', sortable: true, render: (r) => <StatusBadge value={r.status} map={RESERVATION_STATUSES} /> },
];

const FILTERS = [{ name: 'status', label: 'Statut', options: toOptions(RESERVATION_STATUSES) }];

export default function AdminReservationsPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <div className="page-header">
        <h1>Gestion des réservations</h1>
      </div>
      <ResourceTable
        endpoint="/reservations"
        columns={COLUMNS}
        filters={FILTERS}
        refreshKey={refreshKey}
        searchPlaceholder="Matériel, e-mail ou nom…"
        actions={(reservation) => (
          <>
            <Link to={`/reservations/${reservation.id}`} className="btn btn-ghost btn-sm">Détail</Link>
            <ReservationAdminActions reservation={reservation} onDone={() => setRefreshKey((key) => key + 1)} />
          </>
        )}
      />
    </>
  );
}
