import { query } from 'express-validator';
import { supportedModules } from '../services/search.service.js';

const moduleKeys = supportedModules.map((entry) => entry.key);

const validateModuleValue = (value) => {
  if (typeof value !== 'string') return false;
  return moduleKeys.includes(value.trim());
};

const validateModuleCollection = (value) => {
  if (typeof value === 'undefined') return true;
  if (Array.isArray(value)) {
    const invalid = value.some((entry) => !validateModuleValue(entry));
    if (invalid) {
      throw new Error('Módulo inválido');
    }
    return true;
  }

  if (typeof value === 'string') {
    const entries = value.split(',').map((entry) => entry.trim()).filter(Boolean);
    const invalid = entries.some((entry) => !moduleKeys.includes(entry));
    if (invalid) {
      throw new Error('Módulo inválido');
    }
    return true;
  }

  return true;
};

export const globalSearchValidator = [
  query('q').optional().isString().trim().isLength({ max: 64 }),
  query('limit').optional().isInt({ min: 1, max: 10 }),
  query('module').optional().custom((value) => {
    if (!validateModuleValue(value)) {
      throw new Error('Módulo inválido');
    }
    return true;
  }),
  query('modules').optional().custom((value) => validateModuleCollection(value))
];
