import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const saleLineSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  description: { type: String, trim: true },
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  isVatExempt: { type: Boolean, default: false },
  vatRate: { type: Number, default: 0, min: 0 },
  netAmount: { type: Number, required: true, min: 0 },
  vatAmount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 }
}, { _id: false });

const saleSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  documentNumber: { type: String, required: true },
  date: { type: Date, required: true },
  lines: { type: [saleLineSchema], required: true },
  subtotal: { type: Number, required: true },
  vatAmount: { type: Number, required: true },
  total: { type: Number, required: true },
  expenses: {
    type: [{
      concept: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, min: 0 },
      accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' }
    }],
    default: []
  },
  totalExpenses: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'PEN' },
  status: { type: String, enum: ['draft', 'issued', 'paid'], default: 'draft' },
  journalEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry', default: null }
}, {
  timestamps: true
});

saleSchema.plugin(companyScopedPlugin);

saleSchema.index({ companyId: 1, documentNumber: 1 }, { unique: true });
saleSchema.index({ companyId: 1, customerName: 1, date: -1 });
saleSchema.index({ companyId: 1, customerName: 'text', documentNumber: 'text' }, {
  name: 'sale_text_index',
  weights: { customerName: 5, documentNumber: 3 }
});

export const Sale = mongoose.model('Sale', saleSchema);
