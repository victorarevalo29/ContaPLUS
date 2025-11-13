import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  module: { type: String, required: true },
  action: { type: String, required: true },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
  ipAddress: { type: String, default: null },
  timestamp: { type: Date, default: Date.now }
}, {
  timestamps: true
});

activityLogSchema.plugin(companyScopedPlugin);

activityLogSchema.index({ companyId: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
