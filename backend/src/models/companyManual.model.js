import mongoose from 'mongoose';
import { DEFAULT_MANUAL_CONTENT } from '../constants/manualTemplate.js';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const companyManualSchema = new mongoose.Schema({
  contentMarkdown: {
    type: String,
    default: DEFAULT_MANUAL_CONTENT
  },
  lastEditedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true
});

companyManualSchema.plugin(companyScopedPlugin);

companyManualSchema.index({ companyId: 1 }, { unique: true });

export const CompanyManual = mongoose.model('CompanyManual', companyManualSchema);
