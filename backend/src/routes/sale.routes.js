import { Router } from 'express';
import { listSales, createSale, getSale, updateSale, deleteSale } from '../controllers/sale.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { createSaleValidator, updateSaleValidator, saleIdParamValidator } from '../validators/sale.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', listSales);
router.get('/:saleId', saleIdParamValidator, getSale);
router.post('/', authorizeRoles('Administrador', 'Contador'), createSaleValidator, createSale);
router.put('/:saleId', authorizeRoles('Administrador', 'Contador'), updateSaleValidator, updateSale);
router.delete('/:saleId', authorizeRoles('Administrador', 'Contador'), saleIdParamValidator, deleteSale);

export default router;
