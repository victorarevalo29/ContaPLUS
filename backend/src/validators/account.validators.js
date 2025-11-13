import { body, param } from 'express-validator';

export const accountIdValidator = [
  param('accountId').isMongoId()
];

export const createAccountValidator = [
  body('code').isString().notEmpty(),
  body('name').isString().notEmpty(),
  body('type').isIn(['Activo', 'Pasivo', 'Patrimonio', 'Ingreso', 'Gasto']),
  body('parentId').optional().isMongoId()
];

export const updateAccountValidator = [
  param('accountId').isMongoId(),
  body('code').optional().isString().notEmpty(),
  body('name').optional().isString().notEmpty(),
  body('type').optional().isIn(['Activo', 'Pasivo', 'Patrimonio', 'Ingreso', 'Gasto']),
  body('parentId').optional().isMongoId()
];

export const reorderAccountValidator = [
  body('sourceId').isMongoId(),
  body('targetId').isMongoId()
];
