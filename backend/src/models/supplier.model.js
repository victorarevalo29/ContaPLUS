import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  taxId: { type: String, trim: true },
  contactEmail: { type: String, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  balance: { type: Number, default: 0 }
}, {
  timestamps: true
});

supplierSchema.plugin(companyScopedPlugin);

supplierSchema.index({ companyId: 1, name: 1 });
supplierSchema.index({ companyId: 1, name: 'text', taxId: 'text', contactEmail: 'text' }, {
  name: 'supplier_text_index',
  weights: { name: 5, taxId: 3, contactEmail: 1 }
});

export const Supplier = mongoose.model('Supplier', supplierSchema);
