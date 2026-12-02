import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { StatusBadge } from '../../components/generic/Badge.jsx';
import FormBuilder from '../../components/generic/FormBuilder.jsx';
import Modal from '../../components/generic/Modal.jsx';
import ResourceTable from '../../components/generic/ResourceTable.jsx';
import { CONDITIONS, LOG_TYPES } from '../../constants/reservations.js';
import { toOptions } from '../../constants/users.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../utils/format.js';

const COLUMNS = [
  { key: 'createdAt', label: 'Date', sortable: true, render: (l) => formatDateTime(l.createdAt) },
  { key: 'type', label: 'Type', sortable: true, render: (l) => <StatusBadge value={l.type} map={LOG_TYPES} /> },
  { key: 'equipment', label: 'Matériel', render: (l) => <Link to={`/materiel/${l.equipment.id}`}>{l.equipment.name}</Link> },
  {
    key: 'reservationId',
    label: 'Réservation',
    render: (l) => (l.reservationId ? <Link to={`/reservations/${l.reservationId}`}>#{l.reservationId}</Link> : '—'),
  },
  { key: 'condition', label: 'État', render: (l) => (l.condition ? <StatusBadge value={l.condition} map={CONDITIONS} /> : '—') },
  { key: 'note', label: 'Note', render: (l) => l.note || '—' },
  { key: 'author', label: 'Auteur', render: (l) => l.author?.name ?? '—' },
];

export default function AdminUsageLogsPage() {
  const notify = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [equipmentOptions, setEquipmentOptions] = useState([]);

  useEffect(() => {
    api('/equipments', { params: { limit: 100, sort: 'name' } })
      .then((result) => setEquipmentOptions(result.data.map((e) => ({ value: String(e.id), label: e.name }))))
      .catch(() => setEquipmentOptions([]));
  }, [refreshKey]);

  const fields = [
    { name: 'equipmentId', label: 'Matériel', type: 'select', required: true, options: equipmentOptions },
    { name: 'note', label: 'Opération réalisée', type: 'textarea', required: true, minLength: 3, maxLength: 500 },
    { name: 'condition', label: 'État constaté', type: 'select', options: toOptions(CONDITIONS), placeholder: 'Non précisé' },
    {
      name: 'equipmentStatus',
      label: 'Nouveau statut du matériel',
      type: 'select',
      placeholder: 'Inchangé',
      options: [
        { value: 'AVAILABLE', label: 'Disponible (remis en service)' },
        { value: 'MAINTENANCE', label: 'En maintenance' },
      ],
    },
  ];

  const filters = [
    { name: 'type', label: 'Type', options: toOptions(LOG_TYPES) },
    { name: 'equipmentId', label: 'Matériel', options: equipmentOptions },
  ];

  const save = async (values) => {
    await api('/usage-logs', { method: 'POST', body: values });
    notify('Opération enregistrée');
    setOpen(false);
    setRefreshKey((key) => key + 1);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Suivi d’usage</h1>
          <p className="muted">Historique des remises, retours, incidents et maintenances.</p>
        </div>
      </div>

      <ResourceTable
        endpoint="/usage-logs"
        columns={COLUMNS}
        filters={filters}
        refreshKey={refreshKey}
        searchPlaceholder="Rechercher dans les notes…"
        toolbar={
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
            + Enregistrer une maintenance
          </button>
        }
      />

      <Modal open={open} title="Nouvelle opération de maintenance" onClose={() => setOpen(false)}>
        <FormBuilder fields={fields} onSubmit={save} onCancel={() => setOpen(false)} />
      </Modal>
    </>
  );
}
