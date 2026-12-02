export const isUniqueError = (err) => /UNIQUE constraint failed/i.test(err?.message ?? '');

export const isForeignKeyError = (err) => /FOREIGN KEY constraint failed/i.test(err?.message ?? '');
