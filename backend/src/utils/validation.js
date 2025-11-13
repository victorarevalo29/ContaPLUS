import { validationResult } from 'express-validator';

export const ensureValid = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const error = new Error('Datos inválidos');
    error.status = 422;
    error.details = errors.array();
    throw error;
  }
};
