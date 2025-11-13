import { body } from 'express-validator';

export const updateVatValidator = [
  body('vatPercentage').isFloat({ min: 0 })
];
