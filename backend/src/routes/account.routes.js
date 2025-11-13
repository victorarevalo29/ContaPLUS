import { Router } from 'express';
import { listAccounts, createAccount, updateAccount, getAccount, deleteAccount, getAccountTree, reorderAccounts } from '../controllers/account.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { createAccountValidator, updateAccountValidator, accountIdValidator, reorderAccountValidator } from '../validators/account.validators.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', listAccounts);
router.get('/tree', getAccountTree);
router.get('/:accountId', accountIdValidator, getAccount);
router.post('/', authorizeRoles('Administrador', 'Contador'), createAccountValidator, createAccount);
router.put('/:accountId', authorizeRoles('Administrador', 'Contador'), updateAccountValidator, updateAccount);
router.delete('/:accountId', authorizeRoles('Administrador', 'Contador'), accountIdValidator, deleteAccount);
router.post('/reorder', authorizeRoles('Administrador', 'Contador'), reorderAccountValidator, reorderAccounts);

export default router;
