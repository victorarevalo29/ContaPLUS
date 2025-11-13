import { body, param, query } from 'express-validator';

export const createInventoryValidator = [
  body('sku').isString().notEmpty(),
  body('name').isString().notEmpty(),
  body('unit').isString().notEmpty(),
  body('cost').optional().isFloat({ min: 0 }),
  body('price').optional().isFloat({ min: 0 }),
  body('stockQty').optional().isFloat({ min: 0 })
];

export const updateInventoryValidator = [
  param('itemId').isMongoId(),
  body('name').optional().isString().notEmpty(),
  body('unit').optional().isString().notEmpty(),
  body('cost').optional().isFloat({ min: 0 }),
  body('price').optional().isFloat({ min: 0 }),
  body('stockQty').optional().isFloat({ min: 0 })
];

export const inventoryIdParamValidator = [
  param('itemId').isMongoId()
];

export const kardexQueryValidator = [
  query('itemId').optional().isMongoId(),
  query('method').optional().isString().custom((value) => {
    const allowed = ['PEPS', 'UEPS', 'PROMEDIO'];
    if (!allowed.includes(value.toUpperCase())) {
      throw new Error('Método inválido');
    }
    return true;
  }),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601()
];

export const listInventoryQueryValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('pageSize').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sortBy')
    .optional()
    .isString()
    .isIn(['name', 'sku', 'unit', 'stockQty', 'cost', 'price', 'createdAt']),
  query('direction').optional().isString().isIn(['asc', 'desc']),
  query('search').optional().isString()
];
