import { Router } from 'express';
import { ledgerByAccount } from '../controllers/ledger.controller.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', ledgerByAccount);

export default router;
