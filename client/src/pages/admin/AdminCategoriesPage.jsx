import { useState } from 'react';
import { api } from '../../api/client.js';
import { useConfirm } from '../../components/generic/ConfirmModal.jsx';
import FormBuilder from '../../components/generic/FormBuilder.jsx';
import Modal from '../../components/generic/Modal.jsx';
import ResourceTable from '../../components/generic/ResourceTable.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const COLUMNS = [
  { key: 'name', label: 'Nom', sortable: true },
  { key: 'description', label: 'Description', render: (c) => c.description || <span className="muted">—</span> },
  { key: 'equipmentCount', label: 'Matériels', sortable: true },
];

const FIELDS = [
  { name: 'name', label: 'Nom', required: true, minLength: 2, maxLength: 60 },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 500 },
];

export default function AdminCategoriesPage() {
  const confirm = useConfirm();
  const notify = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  // null = fermé, {} = création, { id, ... } = modification
  const [editing, setEditing] = useState(null);

  const refresh = () => setRefreshKey((key) => key + 1);

  const save = async (values) => {
    if (editing.id) {
      await api(`/categories/${editing.id}`, { method: 'PUT', body: values });
      notify('Catégorie modifiée');
    } else {
      await api('/categories', { method: 'POST', body: values });
      notify('Catégorie créée');
    }
    setEditing(null);
    refresh();
  };

  const remove = async (category) => {
    const ok = await confirm({
      title: 'Supprimer la catégorie',
      message: `Supprimer « ${category.name} » ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/categories/${category.id}`, { method: 'DELETE' });
      notify('Catégorie supprimée');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Catégories</h1>
      </div>

      <ResourceTable
        endpoint="/categories"
        columns={COLUMNS}
        refreshKey={refreshKey}
        initialQuery={{ sort: 'name' }}
        searchPlaceholder="Rechercher une catégorie…"
        toolbar={
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
            + Nouvelle catégorie
          </button>
        }
        actions={(category) => (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(category)}>
              Modifier
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(category)}>
              Supprimer
            </button>
          </>
        )}
      />

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <FormBuilder
            key={editing.id ?? 'new'}
            fields={FIELDS}
            initialValues={editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
    </>
  );
}
