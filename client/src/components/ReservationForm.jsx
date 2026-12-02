import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { countDays, formatPrice, todayString } from '../utils/format.js';
import FormBuilder from './generic/FormBuilder.jsx';

const MAX_DAYS = 30;

export default function ReservationForm({ equipment }) {
  const navigate = useNavigate();
  const notify = useToast();
  const [days, setDays] = useState(0);
  const today = todayString();

  const fields = [
    { name: 'startDate', label: 'Du', type: 'date', required: true, min: today, validate: (v) => (v < today ? 'Date déjà passée' : null) },
    {
      name: 'endDate',
      label: 'Au',
      type: 'date',
      required: true,
      min: today,
      validate: (v, values) => {
        if (values.startDate && v < values.startDate) return 'La date de fin doit suivre la date de début';
        if (countDays(values.startDate, v) > MAX_DAYS) return `Durée maximale : ${MAX_DAYS} jours`;
        return null;
      },
    },
    { name: 'userComment', label: 'Commentaire (optionnel)', type: 'textarea', maxLength: 500, rows: 2 },
  ];

  const handleSubmit = async (values) => {
    const reservation = await api('/reservations', {
      method: 'POST',
      body: { ...values, equipmentId: equipment.id },
    });
    notify('Demande de réservation envoyée');
    navigate(`/reservations/${reservation.id}`);
  };

  return (
    <>
      <FormBuilder
        fields={fields}
        onSubmit={handleSubmit}
        submitLabel="Demander la réservation"
        onValuesChange={(values) => setDays(countDays(values.startDate, values.endDate))}
      />
      {days > 0 && (
        <p className="estimate">
          {days} jour{days > 1 ? 's' : ''} × {formatPrice(equipment.dailyPrice)} ={' '}
          <strong>{formatPrice(days * equipment.dailyPrice)}</strong>
        </p>
      )}
    </>
  );
}
