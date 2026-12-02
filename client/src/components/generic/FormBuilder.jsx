import { useEffect, useState } from 'react';

/*
 * Générateur de formulaires à partir d'une configuration :
 *
 * <FormBuilder
 *   fields={[
 *     { name: 'email', label: 'E-mail', type: 'email', required: true },
 *     { name: 'role', label: 'Rôle', type: 'select', options: [{ value: 'USER', label: 'Utilisateur' }] },
 *   ]}
 *   onSubmit={async (values) => api(...)}
 * />
 *
 * Types : text, email, password, number, date, url, textarea, select, checkbox.
 * Options d'un champ : required, minLength, maxLength, min, max, placeholder, help,
 * validate(value, values), omitIfEmpty (champ non envoyé s'il est vide),
 * exclude (champ jamais envoyé, ex. confirmation), hidden(values).
 * Les erreurs renvoyées par l'API ({ details: [{ field, message }] }) s'affichent sous le champ.
 */

function emptyValue(field) {
  return field.type === 'checkbox' ? false : '';
}

function buildInitialValues(fields, initialValues = {}) {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      initialValues[field.name] ?? field.defaultValue ?? emptyValue(field),
    ]),
  );
}

function validateField(field, value, values) {
  const isEmpty = value === '' || value === null || value === undefined;
  if (field.required && (isEmpty || value === false)) return 'Champ obligatoire';
  if (isEmpty) return null;

  const text = String(value);
  if (field.minLength && text.length < field.minLength) return `${field.minLength} caractères minimum`;
  if (field.maxLength && text.length > field.maxLength) return `${field.maxLength} caractères maximum`;

  if (field.type === 'number') {
    const number = Number(value);
    if (Number.isNaN(number)) return 'Nombre invalide';
    if (field.min !== undefined && number < field.min) return `Valeur minimale : ${field.min}`;
    if (field.max !== undefined && number > field.max) return `Valeur maximale : ${field.max}`;
  }
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Adresse e-mail invalide';
  if (field.type === 'url' && !/^https?:\/\/\S+$/i.test(text)) return 'URL invalide (http:// ou https://)';

  return field.validate?.(value, values) || null;
}

export default function FormBuilder({
  fields,
  initialValues,
  onSubmit,
  onCancel,
  onValuesChange,
  submitLabel = 'Enregistrer',
  cancelLabel = 'Annuler',
  resetOnSuccess = false,
}) {
  const [values, setValues] = useState(() => buildInitialValues(fields, initialValues));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onValuesChange?.(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values]);

  const visibleFields = fields.filter((field) => !field.hidden?.(values));

  const handleChange = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const nextErrors = {};
    for (const field of visibleFields) {
      const error = validateField(field, values[field.name], values);
      if (error) nextErrors[field.name] = error;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {};
    for (const field of visibleFields) {
      if (field.exclude) continue;
      let value = values[field.name];
      if (value === '' && (field.omitIfEmpty || field.type === 'number' || field.type === 'select')) continue;
      if (field.type === 'number') value = Number(value);
      payload[field.name] = value;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      if (resetOnSuccess) setValues(buildInitialValues(fields));
    } catch (err) {
      if (err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
      setFormError(err.message || 'Une erreur est survenue');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert-error">{formError}</div>}

      {visibleFields.map((field) => (
        <FormField
          key={field.name}
          field={field}
          value={values[field.name]}
          error={errors[field.name]}
          onChange={handleChange}
        />
      ))}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            {cancelLabel}
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Envoi…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function FormField({ field, value, error, onChange }) {
  const id = `field-${field.name}`;
  const common = {
    id,
    name: field.name,
    disabled: field.disabled,
    placeholder: field.placeholder,
    autoComplete: field.autoComplete,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
    className: `input${error ? ' input-error' : ''}`,
  };
  const handle = (event) => onChange(field.name, event.target.value);

  let control;
  switch (field.type) {
    case 'textarea':
      control = <textarea {...common} rows={field.rows ?? 3} value={value} onChange={handle} />;
      break;
    case 'select':
      control = (
        <select {...common} value={value} onChange={handle}>
          <option value="">{field.placeholder ?? '— Choisir —'}</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'checkbox':
      return (
        <div className="form-field form-field-checkbox">
          <label htmlFor={id}>
            <input
              id={id}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(e) => onChange(field.name, e.target.checked)}
            />
            {field.label}
          </label>
          {error && <p id={`${id}-error`} className="field-error">{error}</p>}
        </div>
      );
    default:
      control = (
        <input
          {...common}
          type={field.type ?? 'text'}
          value={value}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={handle}
        />
      );
  }

  return (
    <div className="form-field">
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="required"> *</span>}
      </label>
      {control}
      {field.help && !error && <p className="field-help">{field.help}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}
