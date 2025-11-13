import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { authorizeRoles } from '../middleware/authorization.js';
import {
  listUsers,
  createUser,
  updateUser,
  toggleUserActive,
  listActivity
} from '../controllers/admin.controller.js';
import {
  createUserValidator,
  updateAdminUserValidator,
  toggleUserValidator
} from '../validators/admin.validators.js';

const router = Router();

router.use(injectCompanyAndAuth(), authorizeRoles('Administrador'));

router.get('/users', listUsers);
router.post('/users', createUserValidator, createUser);
router.put('/users/:id', updateAdminUserValidator, updateUser);
router.patch('/users/:id/activate', toggleUserValidator, toggleUserActive);
router.get('/activity', listActivity);

export default router;