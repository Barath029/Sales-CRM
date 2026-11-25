import { Router } from 'express';
import {
  listCompanies,
  createCompany,
  getCompanyById,
  updateCompany,
  bulkReassign,
} from './company.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';
import { requireRole } from '../../middleware/rbac.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', listCompanies);
router.post('/', createCompany);
router.get('/:id', getCompanyById);
router.patch('/:id', updateCompany);
router.post('/bulk-reassign', requireRole('sales_manager'), bulkReassign);

export default router;
