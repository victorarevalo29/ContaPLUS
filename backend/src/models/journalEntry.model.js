import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const journalLineSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  description: { type: String, trim: true },
  debit: { type: Number, default: 0, min: 0 },
  credit: { type: Number, default: 0, min: 0 }
}, { _id: false });

const journalEntrySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  description: { type: String, trim: true },
  lines: {
    type: [journalLineSchema],
    validate: {
      validator: (lines) => Array.isArray(lines) && lines.length > 0,
      message: 'Debe incluir líneas contables'
    }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  posted: { type: Boolean, default: false },
  postedAt: { type: Date, default: null }
}, {
  timestamps: true
});

journalEntrySchema.plugin(companyScopedPlugin);
journalEntrySchema.index({ companyId: 1, date: -1 });
journalEntrySchema.index({ companyId: 1, posted: 1 });
journalEntrySchema.index({ companyId: 1, description: 'text' }, {
  name: 'journal_entry_text_index',
  weights: { description: 5 }
});

export const JournalEntry = mongoose.model('JournalEntry', journalEntrySchema);
