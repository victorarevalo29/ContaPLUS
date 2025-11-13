import { ActivityLog } from '../models/activityLog.model.js';

export const logActivity = (module, action) => async (req, res, next) => {
  try {
    const payload = {
      module,
      action,
      details: {
        path: req.originalUrl,
        method: req.method,
        body: req.body,
        params: req.params,
        query: req.query
      },
      userId: req.user?.id || req.user?._id,
      companyId: req.companyId,
      ipAddress: req.ip
    };
    await ActivityLog.create(payload);
    next();
  } catch (error) {
    next(error);
  }
};
