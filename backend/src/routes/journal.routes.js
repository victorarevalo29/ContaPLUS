import { Router } from 'express';
import { listJournalEntries, createJournalEntry, updateJournalEntry, postJournalEntry, deleteJournalEntry, previewJournal } from '../controllers/journal.controller.js';
import { authorizeRoles } from '../middleware/authorization.js';
import { injectCompanyAndAuth } from '../middleware/injectCompanyAndAuth.js';
import { createJournalValidator, updateJournalValidator, previewJournalValidator } from '../validators/journal.validators.js';

const router = Router();

router.use(injectCompanyAndAuth());

router.get('/', listJournalEntries);
router.post('/preview', authorizeRoles('Administrador', 'Contador'), previewJournalValidator, previewJournal);
router.post('/', authorizeRoles('Administrador', 'Contador'), createJournalValidator, createJournalEntry);
router.put('/:journalId', authorizeRoles('Administrador', 'Contador'), updateJournalValidator, updateJournalEntry);
router.post('/:journalId/post', authorizeRoles('Administrador', 'Contador'), postJournalEntry);
router.delete('/:journalId', authorizeRoles('Administrador', 'Contador'), deleteJournalEntry);

export default router;
