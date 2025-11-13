import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { getDashboardKpis } from '../controllers/analytics.controller.js';

const router = Router();

router.use(injectCompanyAndAuth(), authorizeRoles('Administrador', 'Contador', 'Analista'));

router.get('/kpi', getDashboardKpis);

export default router;
