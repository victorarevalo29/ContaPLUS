import mongoose from 'mongoose';
import { env } from '../config/env.js';

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  vatPercentage: {
    type: Number,
    required: true,
    min: 0,
    default: () => env.defaultVatPercentage
  },
  logoUrl: { type: String, default: null },
  settings: {
    currency: { type: String, default: 'USD' },
    fiscalYearStart: { type: Date, default: null },
    contactEmail: { type: String, trim: true, default: null },
    language: { type: String, enum: ['es', 'en'], default: 'es' },
    appearance: {
      mode: { type: String, enum: ['dark', 'light', 'system'], default: 'dark' },
      brightness: { type: Number, min: 50, max: 150, default: 100 }
    },
    logoMeta: {
      filename: { type: String, default: null },
      size: { type: Number, default: null }
    }
  }
}, {
  timestamps: true
});

export const Company = mongoose.model('Company', companySchema);
