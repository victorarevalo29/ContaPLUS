import { body } from 'express-validator';

export const updateOnboardingPreferencesValidator = [
  body('dismissed').optional().isBoolean()
];
