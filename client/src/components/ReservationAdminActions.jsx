import { useState } from 'react';
import { api } from '../api/client.js';
import { CONDITIONS } from '../constants/reservations.js';
import { toOptions } from '../constants/users.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, fullName } from '../utils/format.js';
import FormBuilder from './generic/FormBuilder.jsx';
import Modal from './generic/Modal.jsx';

const conditionOptions = toOptions(CONDITIONS);

// Une action par étape du cycle : chaque action ouvre une modale avec son formulaire
const ACTIONS = {
  approve: {
    label: 'Valider',
    title: 'Valider la réservation',
    button: 'btn-primary',
    fields: [{ name: 'adminComment', label: 'Message pour l’emprunteur (optionnel)', type: 'textarea', maxLength: 500 }],
    request: (id, values) => api(`/reservations/${id}/status`, { method: 'PATCH', body: { ...values, status: 'APPROVED' } }),
    success: 'Réservation validée',
  },
  reject: {
    label: 'Refuser',
    title: 'Refuser la réservation',
    button: 'btn-danger',
    fields: [{ name: 'adminComment', label: 'Motif du refus', type: 'textarea', required: true, maxLength: 500 }],
    request: (id, values) => api(`/reservations/${id}/status`, { method: 'PATCH', body: { ...values, status: 'REJECTED' } }),
    success: 'Réservation refusée',
  },
  checkout: {
    label: 'Remettre',
    title: 'Remise du matériel',
    button: 'btn-primary',
    fields: [
      { name: 'condition', label: 'État au départ', type: 'select', required: true, options: conditionOptions, defaultValue: 'GOOD' },
      { name: 'note', label: 'Remarque', type: 'textarea', maxLength: 500 },
    ],
    request: (id, values) => api(`/reservations/${id}/checkout`, { method: 'POST', body: values }),
    success: 'Matériel remis à l’emprunteur',
  },
  return: {
    label: 'Retour',
    title: 'Retour du matériel',
    button: 'btn-primary',
    fields: [
      {
        name: 'condition',
        label: 'État au retour',
        type: 'select',
        required: true,
        options: conditionOptions,
        help: '« Endommagé » passe automatiquement le matériel en maintenance',
      },
      { name: 'note', label: 'Remarque', type: 'textarea', maxLength: 500 },
    ],
    request: (id, values) => api(`/reservations/${id}/return`, { method: 'POST', body: values }),
    success: 'Retour enregistré',
  },
};

const AVAILABLE_ACTIONS = {
  PENDING: ['approve', 'reject'],
  APPROVED: ['checkout'],
  IN_PROGRESS: ['return'],
};

/** Boutons d'opérations admin d'une réservation, selon son statut. */
export default function ReservationAdminActions({ reservation, onDone }) {
  const notify = useToast();
  const [current, setCurrent] = useState(null);
  const keys = AVAILABLE_ACTIONS[reservation.status] ?? [];
  const action = current && ACTIONS[current];

  const submit = async (values) => {
    await action.request(reservation.id, values);
    notify(action.success);
    setCurrent(null);
    onDone?.();
  };

  if (keys.length === 0) return null;

  return (
    <>
      {keys.map((key) => (
        <button key={key} type="button" className={`btn btn-sm ${ACTIONS[key].button}`} onClick={() => setCurrent(key)}>
          {ACTIONS[key].label}
        </button>
      ))}

      <Modal open={Boolean(action)} title={action?.title} onClose={() => setCurrent(null)}>
        {action && (
          <>
            <p className="muted">
              {reservation.equipment.name} — {fullName(reservation.user)}, du {formatDate(reservation.startDate)} au{' '}
              {formatDate(reservation.endDate)}
            </p>
            <FormBuilder
              key={current}
              fields={action.fields}
              onSubmit={submit}
              onCancel={() => setCurrent(null)}
              submitLabel={action.label}
            />
          </>
        )}
      </Modal>
    </>
  );
}
