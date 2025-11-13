import { Router } from 'express';
import { listPurchases, createPurchase, getPurchase, updatePurchase, deletePurchase } from '../controllers/purchase.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { createPurchaseValidator, purchaseIdParamValidator, updatePurchaseValidator } from '../validators/purchase.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', listPurchases);
router.get('/:purchaseId', purchaseIdParamValidator, getPurchase);
router.post('/', authorizeRoles('Administrador', 'Contador'), createPurchaseValidator, createPurchase);
router.put('/:purchaseId', authorizeRoles('Administrador', 'Contador'), updatePurchaseValidator, updatePurchase);
router.delete('/:purchaseId', authorizeRoles('Administrador', 'Contador'), purchaseIdParamValidator, deletePurchase);

export default router;
