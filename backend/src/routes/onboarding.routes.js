import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { fetchOnboardingStatus, patchOnboardingPreferences } from '../controllers/onboarding.controller.js';
import { updateOnboardingPreferencesValidator } from '../validators/onboarding.validators.js';

const router = Router();

router.use(injectCompanyAndAuth());
router.use(authorizeRoles('Administrador'));

router.get('/status', fetchOnboardingStatus);
router.patch('/preferences', updateOnboardingPreferencesValidator, patchOnboardingPreferences);

export default router;
