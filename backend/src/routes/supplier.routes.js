import { Router } from 'express';
import { listSuppliers, createSupplier, updateSupplier, getSupplier, deleteSupplier } from '../controllers/supplier.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { createSupplierValidator, updateSupplierValidator, supplierIdParamValidator } from '../validators/supplier.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', listSuppliers);
router.get('/:supplierId', supplierIdParamValidator, getSupplier);
router.post('/', authorizeRoles('Administrador', 'Contador'), createSupplierValidator, createSupplier);
router.put('/:supplierId', authorizeRoles('Administrador', 'Contador'), updateSupplierValidator, updateSupplier);
router.delete('/:supplierId', authorizeRoles('Administrador', 'Contador'), supplierIdParamValidator, deleteSupplier);

export default router;
