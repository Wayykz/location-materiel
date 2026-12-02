import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import EquipmentImage from '../components/EquipmentImage.jsx';
import { StatusBadge } from '../components/generic/Badge.jsx';
import Loader from '../components/Loader.jsx';
import { EQUIPMENT_STATUSES } from '../constants/equipments.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice } from '../utils/format.js';
import NotFoundPage from './NotFoundPage.jsx';

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [equipment, setEquipment] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    api(`/equipments/${id}`).then(setEquipment).catch(setError);
  }, [id, user]);

  if (error?.status === 404 || error?.status === 400) return <NotFoundPage message="Ce matériel n’existe pas." />;
  if (error) return <div className="alert alert-error">{error.message}</div>;
  if (!equipment) return <Loader />;

  return (
    <>
      <Link to="/catalogue" className="back-link">‹ Retour au catalogue</Link>

      <section className="card">
        <EquipmentImage equipment={equipment} className="equipment-image-lg" />
        <div className="detail-title">
          <div>
            <span className="muted">{equipment.category.name}</span>
            <h1>{equipment.name}</h1>
          </div>
          <StatusBadge value={equipment.status} map={EQUIPMENT_STATUSES} />
        </div>
        <p className="price">{formatPrice(equipment.dailyPrice)} <span className="muted">/ jour</span></p>
        <p>{equipment.description || <span className="muted">Pas de description.</span>}</p>

        {isAdmin && (
          <div className="admin-box">
            <strong>Infos administrateur</strong>
            <p>Numéro de série : {equipment.serialNumber}</p>
            <Link to="/admin/materiel" className="btn btn-ghost btn-sm">Gérer le matériel</Link>
          </div>
        )}
      </section>
    </>
  );
}
