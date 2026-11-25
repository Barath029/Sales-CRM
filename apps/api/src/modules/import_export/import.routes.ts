import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';
import { bulkImport, cleanWorkspace } from './import.controller.js';

const router = Router();

router.use(authenticate);
router.use(tenantContext);

router.post('/bulk', bulkImport);
router.post('/clean-workspace', cleanWorkspace);

export default router;
