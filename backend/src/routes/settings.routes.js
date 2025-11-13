import { Router } from 'express';
import { authorizeRoles } from '../middleware/authorization.js';
import { updateVatPercentage } from '../controllers/settings.controller.js';
import { updateVatValidator } from '../validators/settings.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth(), authorizeRoles('Administrador'));

router.post('/vat', updateVatValidator, updateVatPercentage);

export default router;
