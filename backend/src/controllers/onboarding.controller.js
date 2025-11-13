import { ensureValid } from '../utils/validation.js';
import { getOnboardingStatus, updateOnboardingPreferences } from '../services/onboarding.service.js';

export const fetchOnboardingStatus = async (req, res, next) => {
  try {
    const status = await getOnboardingStatus({ userId: req.user.id, companyId: req.companyId });
    res.json({
      steps: status.steps,
      dismissed: status.dismissed,
      completed: status.completed,
      completedAt: status.completedAt,
      firstSeenAt: status.firstSeenAt,
      updatedAt: status.updatedAt,
      shouldShow: !status.completed && !status.dismissed
    });
  } catch (error) {
    next(error);
  }
};

export const patchOnboardingPreferences = async (req, res, next) => {
  try {
    ensureValid(req);
    const { dismissed } = req.body;
    const status = await updateOnboardingPreferences({ userId: req.user.id, companyId: req.companyId, dismissed });
    res.json({
      steps: status.steps,
      dismissed: status.dismissed,
      completed: !!status.completedAt,
      completedAt: status.completedAt,
      firstSeenAt: status.firstSeenAt,
      updatedAt: status.updatedAt,
      shouldShow: !status.completedAt && !status.dismissed
    });
  } catch (error) {
    next(error);
  }
};
