import { body, param } from 'express-validator';

const validateLines = (lines) => {
  const hasAccount = lines.every((line) => typeof line.accountId === 'string' && line.accountId.trim().length > 0);
  if (!hasAccount) {
    throw new Error('Cada línea debe tener una cuenta válida');
  }
  const hasAmount = lines.every((line) => Number(line.debit || 0) > 0 || Number(line.credit || 0) > 0);
  if (!hasAmount) {
    throw new Error('Cada línea debe tener valores en debe o haber');
  }
  return true;
};

const linesBaseValidator = body('lines').isArray({ min: 2 }).withMessage('Se requieren al menos dos líneas')
  .custom((lines) => {
    return validateLines(lines);
  });

export const createJournalValidator = [
  body('date').isISO8601(),
  body('description').optional().isString(),
  linesBaseValidator,
  body('lines.*.accountId').isMongoId(),
  body('lines.*.debit').optional().isFloat({ min: 0 }),
  body('lines.*.credit').optional().isFloat({ min: 0 })
];

export const updateJournalValidator = [
  param('journalId').isMongoId(),
  body('date').optional().isISO8601(),
  body('description').optional().isString(),
  body('lines').optional().isArray({ min: 2 }).custom((lines) => validateLines(lines)),
  body('lines.*.accountId').optional().isMongoId(),
  body('lines.*.debit').optional().isFloat({ min: 0 }),
  body('lines.*.credit').optional().isFloat({ min: 0 })
];

export const previewJournalValidator = [
  body('type').isIn(['purchase', 'sale']),
  body('data').isObject(),
  body('data.lines').isArray({ min: 1 })
];

