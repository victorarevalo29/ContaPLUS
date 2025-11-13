import { body, param } from 'express-validator';

const validateLines = (lines) => {
  lines.forEach((line) => {
    if (!line.itemId) throw new Error('itemId requerido');
    if (!line.quantity || line.quantity <= 0) throw new Error('quantity inválida');
    if (typeof line.unitCost === 'undefined' || line.unitCost < 0) throw new Error('unitCost inválido');
  });
  return true;
};

export const createPurchaseValidator = [
  body('supplierId').isMongoId(),
  body('invoiceNumber').isString().notEmpty(),
  body('date').isISO8601(),
  body('status').optional().isIn(['draft', 'approved', 'paid']),
  body('currency').optional().isString().isLength({ min: 1, max: 5 }),
  body('autoJournal').optional().isBoolean(),
  body('lines').isArray({ min: 1 }).custom(validateLines),
  body('lines.*.itemId').isMongoId(),
  body('lines.*.isVatExempt').optional().isBoolean(),
  body('lines.*.vatRate').optional().isFloat({ min: 0 })
];

export const updatePurchaseValidator = [
  param('purchaseId').isMongoId(),
  body('invoiceNumber').optional().isString().notEmpty(),
  body('date').optional().isISO8601(),
  body('status').optional().isIn(['draft', 'approved', 'paid']),
  body('currency').optional().isString().isLength({ min: 1, max: 5 }),
  body('autoJournal').optional().isBoolean(),
  body('lines').optional().isArray({ min: 1 }).custom(validateLines),
  body('lines.*.itemId').optional().isMongoId(),
  body('lines.*.isVatExempt').optional().isBoolean(),
  body('lines.*.vatRate').optional().isFloat({ min: 0 })
];

export const purchaseIdParamValidator = [
  param('purchaseId').isMongoId()
];
