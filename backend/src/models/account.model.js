import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const accountSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['Activo', 'Pasivo', 'Patrimonio', 'Ingreso', 'Gasto'],
    required: true
  },
  parentAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null },
  level: { type: Number, min: 1, required: true }
}, {
  timestamps: true
});

accountSchema.plugin(companyScopedPlugin);

accountSchema.index({ companyId: 1, code: 1 }, { unique: true });
accountSchema.index({ companyId: 1, parentAccount: 1 });
accountSchema.index({ companyId: 1, name: 'text', code: 'text' }, {
  name: 'account_text_index',
  weights: { name: 5, code: 3 }
});

export const Account = mongoose.model('Account', accountSchema);
