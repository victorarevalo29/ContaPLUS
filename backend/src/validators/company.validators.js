import { body } from 'express-validator';

export const updateCompanyValidator = [
  body('companyName').optional().isString().notEmpty(),
  body('vatPercentage').optional().isFloat({ min: 0 }),
  body('currency').optional().isString().isLength({ min: 1, max: 5 }),
  body('fiscalYearStart').optional().isISO8601(),
  body('email').optional().isEmail(),
  body('language').optional().isIn(['es', 'en']),
  body('appearanceMode').optional().isIn(['dark', 'light', 'system']),
  body('appearanceBrightness').optional().isInt({ min: 50, max: 150 }).toInt()
];
