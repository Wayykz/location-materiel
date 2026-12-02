import { z } from 'zod';

// Messages d'erreur de validation en français
z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case 'invalid_type':
      return { message: issue.received === 'undefined' ? 'Champ obligatoire' : 'Type de valeur invalide' };
    case 'too_small':
      if (issue.type === 'string') {
        return { message: issue.minimum === 1 ? 'Champ obligatoire' : `${issue.minimum} caractères minimum` };
      }
      return { message: `Valeur minimale : ${issue.minimum}` };
    case 'too_big':
      if (issue.type === 'string') return { message: `${issue.maximum} caractères maximum` };
      return { message: `Valeur maximale : ${issue.maximum}` };
    case 'invalid_string':
      if (issue.validation === 'email') return { message: 'Adresse e-mail invalide' };
      if (issue.validation === 'url') return { message: 'URL invalide' };
      return { message: 'Format invalide' };
    case 'invalid_enum_value':
      return { message: `Valeur attendue : ${issue.options.join(', ')}` };
    default:
      return { message: ctx.defaultError };
  }
});
