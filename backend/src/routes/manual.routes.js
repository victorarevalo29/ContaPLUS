import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { getSystemManual } from '../controllers/manual.controller.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', getSystemManual);

export default router;
