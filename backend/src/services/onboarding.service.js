import { OnboardingProgress } from '../models/onboardingProgress.model.js';

const DEFAULT_STEPS = Object.freeze({
  vatConfigured: false,
  logoUploaded: false,
  inventoryItemCreated: false,
  journalPosted: false
});

const normalizeSteps = (steps = {}) => ({ ...DEFAULT_STEPS, ...steps });

const allStepsCompleted = (steps) => Object.values(steps).every(Boolean);

const ensureProgress = async ({ userId, companyId, touchFirstSeen = false }) => {
  let progress = await OnboardingProgress.findOne({ userId, companyId });
  if (!progress) {
    progress = await OnboardingProgress.create({
      userId,
      companyId,
      steps: DEFAULT_STEPS
    });
  }

  if (touchFirstSeen && !progress.firstSeenAt) {
    progress.firstSeenAt = new Date();
    await progress.save();
  }

  return progress;
};

export const getOnboardingStatus = async ({ userId, companyId }) => {
  const progress = await ensureProgress({ userId, companyId, touchFirstSeen: true });
  const normalizedSteps = normalizeSteps(progress.steps);

  const completed = allStepsCompleted(normalizedSteps);

  if (completed && !progress.completedAt) {
    progress.completedAt = new Date();
    progress.dismissed = true;
    await progress.save();
  }

  return {
    id: progress._id,
    steps: normalizedSteps,
    dismissed: progress.dismissed,
    firstSeenAt: progress.firstSeenAt,
    updatedAt: progress.updatedAt,
    completedAt: progress.completedAt,
    completed
  };
};

export const markOnboardingStep = async ({ userId, companyId, step }) => {
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_STEPS, step)) {
    return null;
  }

  const progress = await ensureProgress({ userId, companyId });
  const steps = normalizeSteps(progress.steps);

  if (steps[step]) {
    return progress;
  }

  steps[step] = true;
  progress.steps = steps;

  if (allStepsCompleted(steps)) {
    progress.completedAt = new Date();
    progress.dismissed = true;
  }

  await progress.save();
  return progress;
};

export const updateOnboardingPreferences = async ({ userId, companyId, dismissed }) => {
  const progress = await ensureProgress({ userId, companyId });
  if (typeof dismissed === 'boolean') {
    progress.dismissed = dismissed;
    if (!dismissed && !progress.firstSeenAt) {
      progress.firstSeenAt = new Date();
    }
  }
  await progress.save();
  return progress;
};

export const ONBOARDING_STEPS = Object.keys(DEFAULT_STEPS);
