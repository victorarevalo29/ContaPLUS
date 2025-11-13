import { Router } from 'express';
import { authorizeRoles } from '../middleware/authorization.js';
import { listActivityLogs } from '../controllers/activityLog.controller.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth(), authorizeRoles('Administrador'));

router.get('/', listActivityLogs);

export default router;
