import { Router } from 'express';
import { listActivities, createActivity, toggleActivityStatus, deleteActivity } from './activity.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', listActivities);
router.post('/', createActivity);
router.patch('/:id/status', toggleActivityStatus);
router.delete('/:id', deleteActivity);

export default router;
