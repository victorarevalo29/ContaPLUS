import { ActivityLog } from '../models/activityLog.model.js';
import dayjs from 'dayjs';

const ALLOWED_ACTIONS = [
  'LOGIN',
  'CREATE_JOURNAL_ENTRY',
  'UPDATE_JOURNAL_ENTRY',
  'POST_JOURNAL_ENTRY',
  'DELETE_JOURNAL_ENTRY',
  'CREATE_PURCHASE',
  'UPDATE_PURCHASE',
  'DELETE_PURCHASE',
  'CREATE_SALE',
  'UPDATE_SALE',
  'DELETE_SALE',
  'CREATE_USER',
  'UPDATE_USER',
  'ACTIVATE_USER',
  'DEACTIVATE_USER',
  'UPDATE_PROFILE'
];

export const listActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, module, userId, dateFrom, dateTo } = req.query;
    const query = {
      companyId: req.companyId,
      action: { $in: ALLOWED_ACTIONS }
    };
    if (module) query.module = module;
    if (userId) query.userId = userId;
    if (dateFrom || dateTo) {
      query.timestamp = {};
      if (dateFrom) query.timestamp.$gte = dayjs(dateFrom).startOf('day').toDate();
      if (dateTo) query.timestamp.$lte = dayjs(dateTo).endOf('day').toDate();
    }

    const total = await ActivityLog.countDocuments(query);
    const logs = await ActivityLog.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('userId', 'name email');

    res.json({
      total,
      page: Number(page),
      limit: Number(limit),
      results: logs.map((log) => ({
        id: log._id,
        module: log.module,
        action: log.action,
        details: log.details,
        createdAt: log.createdAt,
        timestamp: log.timestamp,
        user: log.userId ? { id: log.userId._id, name: log.userId.name, email: log.userId.email } : null
      }))
    });
  } catch (error) {
    next(error);
  }
};
