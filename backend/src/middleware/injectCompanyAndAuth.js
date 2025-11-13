import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/user.model.js';
import { ActivityLog } from '../models/activityLog.model.js';
import { logger } from '../utils/logger.js';

const extractToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.substring(7);
  return null;
};

export const injectCompanyAndAuth = ({ companyScoped = true, allowCompanyParam = false } = {}) => async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Token requerido' });
    }

    const payload = verifyToken(token);
    const user = await User.findOne({
      _id: payload.userId,
      isActive: true
    }).lean();

    if (!user) {
      return res.status(401).json({ message: 'Sesión inválida' });
    }

    const companyId = payload.companyId || user.companyId?.toString();
    if (!companyId) {
      return res.status(401).json({ message: 'Empresa no asociada a la sesión' });
    }

    req.user = {
      id: user._id.toString(),
      name: payload.name || user.name,
      email: user.email,
      role: payload.role || user.role,
      companyId: companyId.toString()
    };

    if (companyScoped) {
      req.companyId = req.user.companyId;
      res.locals.companyId = req.companyId;
    }

    const companyIdParam = req.params.companyId || req.body?.companyId || req.query?.companyId;
    if (companyIdParam && companyIdParam !== req.user.companyId && req.user.role !== 'SuperAdmin') {
      return res.status(403).json({ message: 'No autorizado para acceder a otra empresa' });
    }

    if (!req._activityLogAttached) {
      let sanitizedBody;
      if (req.body && Object.keys(req.body).length) {
        try {
          sanitizedBody = JSON.parse(JSON.stringify(req.body));
          ['password', 'passwordHash', 'newPassword', 'confirmPassword', 'token'].forEach((field) => {
            if (sanitizedBody && Object.prototype.hasOwnProperty.call(sanitizedBody, field)) {
              sanitizedBody[field] = '[REDACTED]';
            }
          });
        } catch (parseError) {
          sanitizedBody = undefined;
        }
      }

      const buildEntry = () => {
        if (res.statusCode >= 400) return null;
        const method = (req.method || '').toUpperCase();
        const normalizedPath = (req.originalUrl || '').replace(/^\/api/, '');

        const createJournalSummary = () => {
          if (!sanitizedBody) return undefined;
          const lines = Array.isArray(sanitizedBody.lines) ? sanitizedBody.lines : [];
          const totalDebit = lines.reduce((acc, line) => acc + Number(line.debit || 0), 0);
          const totalCredit = lines.reduce((acc, line) => acc + Number(line.credit || 0), 0);
          return {
            description: sanitizedBody.description,
            date: sanitizedBody.date,
            lines: lines.length,
            totalDebit,
            totalCredit
          };
        };

        const createPurchaseSummary = () => {
          if (!sanitizedBody) return undefined;
          const lines = Array.isArray(sanitizedBody.lines) ? sanitizedBody.lines : [];
          const total = (lines || []).reduce((acc, line) => acc + Number(line.total || line.totalCost || 0), 0);
          return {
            supplierId: sanitizedBody.supplierId,
            invoiceNumber: sanitizedBody.invoiceNumber,
            date: sanitizedBody.date,
            lines: lines.length,
            total
          };
        };

        const buildSaleSummary = () => {
          if (!sanitizedBody) return undefined;
          const items = Array.isArray(sanitizedBody.items) ? sanitizedBody.items : [];
          const total = Number(sanitizedBody.total || sanitizedBody.grandTotal || 0);
          return {
            customerId: sanitizedBody.customerId,
            documentNumber: sanitizedBody.documentNumber,
            date: sanitizedBody.date,
            items: items.length,
            total
          };
        };

        if (method === 'POST' && /^\/auth\/login/.test(normalizedPath)) {
          return {
            action: 'LOGIN',
            module: 'auth',
            details: {
              email: sanitizedBody?.email,
              path: req.originalUrl
            }
          };
        }

        if (/^\/journal/.test(normalizedPath)) {
          if (method === 'POST' && /\/post\/?$/.test(normalizedPath)) {
            return {
              action: 'POST_JOURNAL_ENTRY',
              module: 'journal',
              details: { journalId: req.params?.journalId }
            };
          }
          if (method === 'POST') {
            return {
              action: 'CREATE_JOURNAL_ENTRY',
              module: 'journal',
              details: createJournalSummary()
            };
          }
          if (method === 'PUT') {
            return {
              action: 'UPDATE_JOURNAL_ENTRY',
              module: 'journal',
              details: { journalId: req.params?.journalId, ...createJournalSummary() }
            };
          }
          if (method === 'DELETE') {
            return {
              action: 'DELETE_JOURNAL_ENTRY',
              module: 'journal',
              details: { journalId: req.params?.journalId }
            };
          }
        }

        if (/^\/purchases/.test(normalizedPath)) {
          if (method === 'POST') {
            return {
              action: 'CREATE_PURCHASE',
              module: 'purchases',
              details: createPurchaseSummary()
            };
          }
          if (method === 'PUT') {
            return {
              action: 'UPDATE_PURCHASE',
              module: 'purchases',
              details: { purchaseId: req.params?.purchaseId, ...createPurchaseSummary() }
            };
          }
          if (method === 'DELETE') {
            return {
              action: 'DELETE_PURCHASE',
              module: 'purchases',
              details: { purchaseId: req.params?.purchaseId }
            };
          }
        }

        if (/^\/sales/.test(normalizedPath)) {
          if (method === 'POST') {
            return {
              action: 'CREATE_SALE',
              module: 'sales',
              details: buildSaleSummary()
            };
          }
          if (method === 'PUT') {
            return {
              action: 'UPDATE_SALE',
              module: 'sales',
              details: { saleId: req.params?.saleId, ...buildSaleSummary() }
            };
          }
          if (method === 'DELETE') {
            return {
              action: 'DELETE_SALE',
              module: 'sales',
              details: { saleId: req.params?.saleId }
            };
          }
        }

        return null;
      };

      res.on('finish', () => {
        const entry = buildEntry();
        if (!entry) return;

        ActivityLog.create({
          userId: req.user.id,
          companyId: req.user.companyId,
          action: entry.action,
          module: entry.module,
          details: entry.details,
          ipAddress: req.ip
        }).catch((logError) => {
          logger.warn({ err: logError }, 'No se pudo registrar la actividad');
        });
      });
      req._activityLogAttached = true;
    }

    next();
  } catch (error) {
    next(error);
  }
};
