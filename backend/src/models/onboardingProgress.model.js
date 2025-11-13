import mongoose from 'mongoose';

const stepsSchema = new mongoose.Schema({
  vatConfigured: { type: Boolean, default: false },
  logoUploaded: { type: Boolean, default: false },
  inventoryItemCreated: { type: Boolean, default: false },
  journalPosted: { type: Boolean, default: false }
}, { _id: false });

const onboardingProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    index: true
  },
  steps: {
    type: stepsSchema,
    default: () => ({})
  },
  dismissed: { type: Boolean, default: false },
  firstSeenAt: { type: Date, default: null },
  completedAt: { type: Date, default: null }
}, {
  timestamps: true
});

onboardingProgressSchema.index({ userId: 1, companyId: 1 }, { unique: true });

export const OnboardingProgress = mongoose.model('OnboardingProgress', onboardingProgressSchema);
