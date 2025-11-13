import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const ledgerPostingSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  date: { type: Date, required: true },
  debit: { type: Number, default: 0, min: 0 },
  credit: { type: Number, default: 0, min: 0 },
  balanceAfter: { type: Number, required: true },
  journalEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry', required: true }
}, {
  timestamps: true
});

ledgerPostingSchema.plugin(companyScopedPlugin);

ledgerPostingSchema.index({ companyId: 1, accountId: 1, date: 1, createdAt: 1 });
ledgerPostingSchema.index({ companyId: 1, journalEntryId: 1 });

export const LedgerPosting = mongoose.model('LedgerPosting', ledgerPostingSchema);
