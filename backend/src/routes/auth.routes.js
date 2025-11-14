import { Router } from 'express';
import { register, login, me, updateProfile, listCompaniesForLogin } from '../controllers/auth.controller.js';
import {
	registerValidator,
	loginValidator,
	updateProfileValidator,
	companyResolverValidator
} from '../validators/auth.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.post('/register', registerValidator, register);
router.post('/login', loginValidator, login);
router.post('/companies', companyResolverValidator, listCompaniesForLogin);
router.get('/me', injectCompanyAndAuth(), me);
router.put('/profile', injectCompanyAndAuth(), updateProfileValidator, updateProfile);

export default router;
