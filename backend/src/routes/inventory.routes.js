import { Router } from 'express';
import { listInventoryItems, createInventoryItem, updateInventoryItem, deleteInventoryItem, getInventoryItem, kardex } from '../controllers/inventory.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import {
	createInventoryValidator,
	updateInventoryValidator,
	inventoryIdParamValidator,
	kardexQueryValidator,
	listInventoryQueryValidator
} from '../validators/inventory.validators.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/items', listInventoryQueryValidator, listInventoryItems);
router.get('/items/:itemId([a-fA-F0-9]{24})', inventoryIdParamValidator, getInventoryItem);
router.get('/items/:itemId([a-fA-F0-9]{24})/kardex', inventoryIdParamValidator, kardexQueryValidator, kardex);
router.post('/items', authorizeRoles('Administrador', 'Contador'), createInventoryValidator, createInventoryItem);
router.put('/items/:itemId([a-fA-F0-9]{24})', authorizeRoles('Administrador', 'Contador'), updateInventoryValidator, updateInventoryItem);
router.delete('/items/:itemId([a-fA-F0-9]{24})', authorizeRoles('Administrador', 'Contador'), inventoryIdParamValidator, deleteInventoryItem);

// Rutas legacy conservadas para compatibilidad
router.get('/', listInventoryItems);
router.get('/kardex', kardexQueryValidator, kardex);
router.get('/:itemId([a-fA-F0-9]{24})', inventoryIdParamValidator, getInventoryItem);
router.post('/', authorizeRoles('Administrador', 'Contador'), createInventoryValidator, createInventoryItem);
router.put('/:itemId([a-fA-F0-9]{24})', authorizeRoles('Administrador', 'Contador'), updateInventoryValidator, updateInventoryItem);
router.delete('/:itemId([a-fA-F0-9]{24})', authorizeRoles('Administrador', 'Contador'), inventoryIdParamValidator, deleteInventoryItem);

export default router;
