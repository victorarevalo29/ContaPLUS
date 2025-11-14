import { body, param } from 'express-validator';

const validateLines = (lines) => {
  lines.forEach((line) => {
    if (!line.itemId) throw new Error('itemId requerido');
    if (!line.quantity || line.quantity <= 0) throw new Error('quantity inválida');
    if (typeof line.unitPrice === 'undefined' || line.unitPrice < 0) throw new Error('unitPrice inválido');
  });
  return true;
};

export const createSaleValidator = [
  body('customerName').isString().notEmpty(),
  body('documentNumber').isString().notEmpty(),
  body('date').isISO8601(),
  body('status').optional().isIn(['draft', 'issued', 'paid']),
  body('currency').optional().isString().isLength({ min: 1, max: 5 }),
  body('autoJournal').optional().isBoolean(),
  body('expenses').optional().isArray({ min: 0 }),
  body('expenses.*.concept').isString().notEmpty(),
  body('expenses.*.amount').isFloat({ min: 0 }),
  body('expenses.*.accountId').optional().isMongoId(),
  body('lines').isArray({ min: 1 }).custom(validateLines),
  body('lines.*.itemId').isMongoId(),
  body('lines.*.isVatExempt').optional().isBoolean(),
  body('lines.*.vatRate').optional().isFloat({ min: 0 })
];

export const updateSaleValidator = [
  param('saleId').isMongoId(),
  body('customerName').optional().isString().notEmpty(),
  body('documentNumber').optional().isString().notEmpty(),
  body('date').optional().isISO8601(),
  body('status').optional().isIn(['draft', 'issued', 'paid']),
  body('currency').optional().isString().isLength({ min: 1, max: 5 }),
  body('autoJournal').optional().isBoolean(),
  body('expenses').optional().isArray({ min: 0 }),
  body('expenses.*.concept').optional().isString().notEmpty(),
  body('expenses.*.amount').optional().isFloat({ min: 0 }),
  body('expenses.*.accountId').optional().isMongoId(),
  body('lines').optional().isArray({ min: 1 }).custom(validateLines),
  body('lines.*.itemId').optional().isMongoId(),
  body('lines.*.isVatExempt').optional().isBoolean(),
  body('lines.*.vatRate').optional().isFloat({ min: 0 })
];

export const saleIdParamValidator = [
  param('saleId').isMongoId()
];
