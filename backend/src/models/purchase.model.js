import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const purchaseLineSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  description: { type: String, trim: true },
  quantity: { type: Number, required: true, min: 0 },
  unitCost: { type: Number, required: true, min: 0 },
  isVatExempt: { type: Boolean, default: false },
  vatRate: { type: Number, default: 0, min: 0 },
  netAmount: { type: Number, required: true, min: 0 },
  vatAmount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 }
}, { _id: false });

const purchaseSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  invoiceNumber: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  lines: { type: [purchaseLineSchema], required: true },
  subtotal: { type: Number, required: true, min: 0 },
  vatAmount: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'PEN' },
  status: { type: String, enum: ['draft', 'approved', 'paid'], default: 'draft' },
  journalEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry', default: null }
}, {
  timestamps: true
});

purchaseSchema.plugin(companyScopedPlugin);

purchaseSchema.index({ companyId: 1, invoiceNumber: 1 }, { unique: true });
purchaseSchema.index({ companyId: 1, supplierId: 1, date: -1 });
purchaseSchema.index({ companyId: 1, invoiceNumber: 'text' }, {
  name: 'purchase_text_index',
  weights: { invoiceNumber: 5 }
});

export const Purchase = mongoose.model('Purchase', purchaseSchema);
