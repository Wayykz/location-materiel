import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { StatusBadge } from '../../components/generic/Badge.jsx';
import { useConfirm } from '../../components/generic/ConfirmModal.jsx';
import FormBuilder from '../../components/generic/FormBuilder.jsx';
import Modal from '../../components/generic/Modal.jsx';
import ResourceTable from '../../components/generic/ResourceTable.jsx';
import { EQUIPMENT_STATUSES } from '../../constants/equipments.js';
import { toOptions } from '../../constants/users.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useCategoryOptions } from '../../hooks/useCategories.js';
import { formatPrice } from '../../utils/format.js';

const COLUMNS = [
  {
    key: 'name',
    label: 'Matériel',
    sortable: true,
    render: (e) => (
      <>
        <Link to={`/materiel/${e.id}`}>{e.name}</Link>
        <div className="muted small">N° {e.serialNumber}</div>
      </>
    ),
  },
  { key: 'category', label: 'Catégorie', render: (e) => e.category.name },
  { key: 'dailyPrice', label: 'Prix / jour', sortable: true, render: (e) => formatPrice(e.dailyPrice) },
  { key: 'status', label: 'Statut', sortable: true, render: (e) => <StatusBadge value={e.status} map={EQUIPMENT_STATUSES} /> },
];

function toFormValues(equipment) {
  if (!equipment.id) return { status: 'AVAILABLE' };
  return {
    ...equipment,
    categoryId: String(equipment.category.id),
    imageUrl: equipment.imageUrl ?? '',
  };
}

export default function AdminEquipmentsPage() {
  const confirm = useConfirm();
  const notify = useToast();
  const categories = useCategoryOptions();
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);

  const refresh = () => setRefreshKey((key) => key + 1);

  const fields = useMemo(
    () => [
      { name: 'name', label: 'Nom', required: true, minLength: 2, maxLength: 100 },
      { name: 'serialNumber', label: 'Numéro de série', required: true, minLength: 3, maxLength: 50 },
      { name: 'categoryId', label: 'Catégorie', type: 'select', required: true, options: categories },
      { name: 'dailyPrice', label: 'Prix par jour (€)', type: 'number', required: true, min: 0, max: 10000, step: '0.5' },
      { name: 'status', label: 'Statut', type: 'select', required: true, options: toOptions(EQUIPMENT_STATUSES) },
      { name: 'imageUrl', label: 'URL de l’image', type: 'url', placeholder: 'https://…' },
      { name: 'description', label: 'Description', type: 'textarea', maxLength: 1000 },
    ],
    [categories],
  );

  const filters = [
    { name: 'status', label: 'Statut', options: toOptions(EQUIPMENT_STATUSES) },
    { name: 'categoryId', label: 'Catégorie', options: categories },
  ];

  const save = async (values) => {
    if (editing.id) {
      await api(`/equipments/${editing.id}`, { method: 'PATCH', body: values });
      notify('Matériel modifié');
    } else {
      await api('/equipments', { method: 'POST', body: values });
      notify('Matériel ajouté');
    }
    setEditing(null);
    refresh();
  };

  const remove = async (equipment) => {
    const ok = await confirm({
      title: 'Supprimer le matériel',
      message: `Supprimer « ${equipment.name} » ? S’il a déjà été loué, passez-le plutôt au statut « Retiré ».`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/equipments/${equipment.id}`, { method: 'DELETE' });
      notify('Matériel supprimé');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Matériel</h1>
      </div>

      <ResourceTable
        endpoint="/equipments"
        columns={COLUMNS}
        filters={filters}
        refreshKey={refreshKey}
        initialQuery={{ sort: 'name' }}
        searchPlaceholder="Nom, description ou n° de série…"
        toolbar={
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
            + Ajouter du matériel
          </button>
        }
        actions={(equipment) => (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(equipment)}>
              Modifier
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(equipment)}>
              Supprimer
            </button>
          </>
        )}
      />

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? 'Modifier le matériel' : 'Ajouter du matériel'}
        onClose={() => setEditing(null)}
        size="lg"
      >
        {editing && (
          <FormBuilder
            key={editing.id ?? 'new'}
            fields={fields}
            initialValues={toFormValues(editing)}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </>
  );
}
