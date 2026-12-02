import { useState } from 'react';

/** Image du matériel, ou une vignette avec l'initiale si pas d'image / image cassée. */
export default function EquipmentImage({ equipment, className = '' }) {
  const [broken, setBroken] = useState(false);

  if (!equipment.imageUrl || broken) {
    return (
      <div className={`equipment-image equipment-image-placeholder ${className}`} aria-hidden="true">
        {equipment.name.charAt(0)}
      </div>
    );
  }
  return (
    <img
      className={`equipment-image ${className}`}
      src={equipment.imageUrl}
      alt={equipment.name}
      onError={() => setBroken(true)}
    />
  );
}
