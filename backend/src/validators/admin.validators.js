import { body, param } from 'express-validator';

export const createUserValidator = [
  body('name').isString().notEmpty(),
  body('email').isEmail(),
  body('role').isString().notEmpty(),
  body('password').isString().isLength({ min: 8 })
];

export const updateAdminUserValidator = [
  param('id').isMongoId(),
  body('name').optional().isString().notEmpty(),
  body('role').optional().isString().notEmpty()
];

export const toggleUserValidator = [
  param('id').isMongoId(),
  body('isActive').isBoolean()
];