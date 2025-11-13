import { Router } from 'express';
import { listUsers, createUser, updateUser, resetPassword } from '../controllers/user.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import {
	createUserValidator,
	updateUserValidator,
	resetPasswordValidator,
	listUsersQueryValidator
} from '../validators/user.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth(), authorizeRoles('Administrador'));

router.get('/', listUsersQueryValidator, listUsers);
router.post('/', createUserValidator, createUser);
router.put('/:userId', updateUserValidator, updateUser);
router.post('/:userId/reset-password', resetPasswordValidator, resetPassword);

export default router;
