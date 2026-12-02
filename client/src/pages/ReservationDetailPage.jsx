import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { StatusBadge } from '../components/generic/Badge.jsx';
import { useConfirm } from '../components/generic/ConfirmModal.jsx';
import FormBuilder from '../components/generic/FormBuilder.jsx';
import Loader from '../components/Loader.jsx';
import ReservationAdminActions from '../components/ReservationAdminActions.jsx';
import { CANCELLABLE, CONDITIONS, LOG_TYPES, RESERVATION_STATUSES } from '../constants/reservations.js';
import { toOptions } from '../constants/users.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatDateTime, formatPrice, fullName } from '../utils/format.js';
import NotFoundPage from './NotFoundPage.jsx';

const INCIDENT_FIELDS = [
  { name: 'note', label: 'Décrivez le problème', type: 'textarea', required: true, minLength: 5, maxLength: 500 },
  { name: 'condition', label: 'État du matériel', type: 'select', options: toOptions(CONDITIONS), placeholder: 'Je ne sais pas' },
];

export default function ReservationDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const confirm = useConfirm();
  const notify = useToast();
  const [reservation, setReservation] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    Promise.all([api(`/reservations/${id}`), api(`/reservations/${id}/logs`)])
      .then(([item, history]) => {
        setReservation(item);
        setLogs(history.data);
      })
      .catch(setError);
  }, [id]);

  useEffect(load, [load]);

  if (error?.status === 404 || error?.status === 400) {
    return <NotFoundPage message="Cette réservation n’existe pas ou ne vous appartient pas." />;
  }
  if (error) return <div className="alert alert-error">{error.message}</div>;
  if (!reservation) return <Loader />;

  const isOwner = reservation.user.id === user.id;

  const cancel = async () => {
    const ok = await confirm({
      title: 'Annuler la réservation',
      message: 'Voulez-vous vraiment annuler cette réservation ?',
      confirmLabel: 'Annuler la réservation',
      cancelLabel: 'Retour',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/reservations/${reservation.id}/cancel`, { method: 'PATCH' });
      notify('Réservation annulée');
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const reportIncident = async (values) => {
    const result = await api(`/reservations/${reservation.id}/incidents`, { method: 'POST', body: values });
    setLogs(result.data);
    notify('Incident signalé à l’équipe');
  };

  return (
    <>
      <Link to={isAdmin && !isOwner ? '/admin/reservations' : '/mes-reservations'} className="back-link">
        ‹ Retour aux réservations
      </Link>

      <div className="page-header">
        <h1>Réservation n°{reservation.id}</h1>
        <StatusBadge value={reservation.status} map={RESERVATION_STATUSES} />
      </div>

      <div className="detail-layout">
        <section className="card">
          <dl className="details">
            <dt>Matériel</dt>
            <dd><Link to={`/materiel/${reservation.equipment.id}`}>{reservation.equipment.name}</Link></dd>
            {isAdmin && (
              <>
                <dt>Emprunteur</dt>
                <dd>{fullName(reservation.user)} ({reservation.user.email})</dd>
              </>
            )}
            <dt>Période</dt>
            <dd>du {formatDate(reservation.startDate)} au {formatDate(reservation.endDate)}</dd>
            <dt>Montant</dt>
            <dd>{formatPrice(reservation.totalPrice)}</dd>
            <dt>Demandée le</dt>
            <dd>{formatDateTime(reservation.createdAt)}</dd>
            {reservation.userComment && (
              <>
                <dt>Commentaire</dt>
                <dd>{reservation.userComment}</dd>
              </>
            )}
            {reservation.adminComment && (
              <>
                <dt>Réponse de l’équipe</dt>
                <dd>{reservation.adminComment}</dd>
              </>
            )}
          </dl>

          <div className="row-actions">
            {isAdmin && <ReservationAdminActions reservation={reservation} onDone={load} />}
            {CANCELLABLE.includes(reservation.status) && (
              <button type="button" className="btn btn-danger btn-sm" onClick={cancel}>
                Annuler la réservation
              </button>
            )}
          </div>
        </section>

        <aside className="card">
          <h2>Suivi d’usage</h2>
          {logs.length === 0 ? (
            <p className="muted">Aucun événement pour le moment.</p>
          ) : (
            <ol className="timeline">
              {logs.map((log) => (
                <li key={log.id}>
                  <div className="timeline-head">
                    <StatusBadge value={log.type} map={LOG_TYPES} />
                    {log.condition && <StatusBadge value={log.condition} map={CONDITIONS} />}
                    <span className="muted small">{formatDateTime(log.createdAt)}</span>
                  </div>
                  {log.note && <p>{log.note}</p>}
                  {log.author && <p className="muted small">par {log.author.name}</p>}
                </li>
              ))}
            </ol>
          )}

          {isOwner && reservation.status === 'IN_PROGRESS' && (
            <div className="incident-form">
              <h3>Signaler un problème</h3>
              <FormBuilder fields={INCIDENT_FIELDS} onSubmit={reportIncident} submitLabel="Signaler" resetOnSuccess />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
