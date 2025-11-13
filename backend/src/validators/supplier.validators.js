import { body, param } from 'express-validator';

export const createSupplierValidator = [
  body('name').isString().notEmpty(),
  body('taxId').optional().isString(),
  body('contactEmail').optional().isEmail(),
  body('phone').optional().isString()
];

export const updateSupplierValidator = [
  param('supplierId').isMongoId(),
  body('name').optional().isString().notEmpty(),
  body('taxId').optional().isString(),
  body('contactEmail').optional().isEmail(),
  body('phone').optional().isString()
];

export const supplierIdParamValidator = [
  param('supplierId').isMongoId()
];
