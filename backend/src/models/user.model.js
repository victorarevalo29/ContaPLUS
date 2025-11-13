import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const roles = ['Administrador', 'Contador', 'Analista', 'Invitado'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: roles, default: 'Invitado' },
  lastLogin: { type: Date, default: null },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

userSchema.plugin(companyScopedPlugin);

userSchema.index({ email: 1, companyId: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
export const userRoles = roles;
