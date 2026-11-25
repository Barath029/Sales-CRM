import { Router } from 'express';
import { getDashboardReports } from './report.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/dashboard', getDashboardReports);

export default router;
