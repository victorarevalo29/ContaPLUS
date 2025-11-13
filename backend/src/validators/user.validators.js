import { body, param, query } from 'express-validator';

export const createUserValidator = [
  body('name').isString().notEmpty(),
  body('email').isEmail(),
  body('role').isString().notEmpty(),
  body('password').isString().isLength({ min: 8 })
];

export const updateUserValidator = [
  param('userId').isMongoId(),
  body('name').optional().isString().notEmpty(),
  body('role').optional().isString().notEmpty(),
  body('isActive').optional().isBoolean()
];

export const resetPasswordValidator = [
  param('userId').isMongoId(),
  body('password').isLength({ min: 6 })
];

export const listUsersQueryValidator = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('pageSize').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sortBy')
    .optional()
    .isString()
    .isIn(['name', 'email', 'role', 'lastLogin', 'createdAt']),
  query('direction').optional().isString().isIn(['asc', 'desc']),
  query('search').optional().isString()
];
