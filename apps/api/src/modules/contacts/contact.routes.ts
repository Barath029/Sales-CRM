import { Router } from 'express';
import {
  listContacts,
  createContact,
  getContactById,
  updateContact,
  deleteContact,
  checkDuplicate,
  mergeContacts,
} from './contact.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', listContacts);
router.get('/check-duplicate', checkDuplicate);
router.post('/', createContact);
router.post('/merge', mergeContacts);
router.get('/:id', getContactById);
router.patch('/:id', updateContact);
router.delete('/:id', deleteContact);

export default router;
