import { createContext, useCallback, useContext, useState } from 'react';
import Modal from './Modal.jsx';

export function ConfirmModal({
  open,
  title = 'Confirmation',
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            autoFocus
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}

const ConfirmContext = createContext(null);

/**
 * Fournit useConfirm() : une confirmation qui s'utilise comme une promesse.
 *   if (await confirm({ message: 'Supprimer ?', danger: true })) { ... }
 */
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) => new Promise((resolve) => setRequest({ ...options, resolve })),
    [],
  );

  const close = (result) => {
    request?.resolve(result);
    setRequest(null);
  };

  const { resolve, ...options } = request ?? {};

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmModal
        {...options}
        open={Boolean(request)}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
      />
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
