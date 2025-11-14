import { body } from 'express-validator';

export const registerValidator = [
  body('name').isString().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('companyName').isString().notEmpty()
];

export const loginValidator = [
  body('email').isEmail(),
  body('password').notEmpty(),
  body('companyId').optional().isMongoId()
];

export const companyResolverValidator = [
  body('email').isEmail()
];

export const updateProfileValidator = [
  body('name').optional().isString().notEmpty(),
  body('currentPassword').optional().isString().isLength({ min: 8 }),
  body('newPassword')
    .optional()
    .isString()
    .isLength({ min: 8 })
    .custom((value, { req }) => {
      if (value && !req.body.currentPassword) {
        throw new Error('Contraseña actual requerida');
      }
      return true;
    })
];
