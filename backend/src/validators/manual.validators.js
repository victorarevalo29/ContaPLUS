import { body } from 'express-validator';

export const updateManualValidator = [
  body('contentMarkdown')
    .isString()
    .withMessage('Contenido requerido')
    .bail()
    .isLength({ min: 1 })
];
