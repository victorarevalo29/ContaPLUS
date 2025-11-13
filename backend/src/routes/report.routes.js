import { Router } from 'express';
import { trialBalance, incomeStatement, balanceSheet } from '../controllers/report.controller.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/trial-balance', trialBalance);
router.get('/income-statement', incomeStatement);
router.get('/balance-sheet', balanceSheet);

export default router;
