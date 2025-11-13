import mongoose from 'mongoose';
import { companyScopedPlugin } from './plugins/companyScoped.js';

const kardexMovementSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: {
    type: String,
    enum: ['purchase', 'sale', 'adjustment', 'reversal'],
    required: true
  },
  reference: { type: String, trim: true },
  quantityIn: { type: Number, default: 0 },
  quantityOut: { type: Number, default: 0 },
  unitCost: { type: Number, default: 0 },
  balanceQty: { type: Number, required: true },
  balanceCost: { type: Number, required: true },
  journalEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry', default: null }
}, { _id: true, timestamps: true });

const inventoryItemSchema = new mongoose.Schema({
  sku: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  unit: { type: String, required: true, trim: true },
  cost: { type: Number, default: 0, min: 0 },
  price: { type: Number, default: 0, min: 0 },
  stockQty: { type: Number, default: 0, min: 0 },
  kardexMovements: { type: [kardexMovementSchema], default: [] }
}, {
  timestamps: true
});

inventoryItemSchema.plugin(companyScopedPlugin);

inventoryItemSchema.index({ companyId: 1, sku: 1 }, { unique: true });
inventoryItemSchema.index({ companyId: 1, name: 1 });
inventoryItemSchema.index({ companyId: 1, name: 'text', sku: 'text', unit: 'text' }, {
  name: 'inventory_item_text_index',
  weights: { name: 5, sku: 4, unit: 1 }
});

export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);
