import { Router } from 'express';
import {
  getCurrentWorkspace,
  updateWorkspace,
  listMembers,
  inviteMember,
  updateOnboardingStep,
} from './workspace.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';
import { requireRole } from '../../middleware/rbac.js';

const router = Router();

// All workspace routes require auth & tenant context
router.use(authenticate, tenantContext);

router.get('/current', getCurrentWorkspace);
router.patch('/current', requireRole('admin'), updateWorkspace);
router.get('/members', listMembers);
router.post('/members/invite', requireRole('admin'), inviteMember);
router.patch('/onboarding', updateOnboardingStep);

export default router;
