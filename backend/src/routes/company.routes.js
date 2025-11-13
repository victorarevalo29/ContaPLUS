import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { getCurrentCompany, updateCurrentCompany, uploadCompanyLogo } from '../controllers/company.controller.js';
import { updateCompanyValidator } from '../validators/company.validators.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/current', getCurrentCompany);
router.put('/current', authorizeRoles('Administrador', 'Contador'), updateCompanyValidator, updateCurrentCompany);
router.post(
	'/current/logo',
	authorizeRoles('Administrador', 'Contador'),
	upload.single('logo'),
	uploadCompanyLogo
);

export default router;
