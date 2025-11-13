import { Router } from 'express';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { globalSearch } from '../controllers/search.controller.js';
import { globalSearchValidator } from '../validators/search.validators.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', globalSearchValidator, globalSearch);

export default router;
