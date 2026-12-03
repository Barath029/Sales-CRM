import { Router } from 'express';
import { chatWithAussie } from './assistant.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';

const router = Router();

router.use(authenticate, tenantContext);
router.post('/chat', chatWithAussie);

export default router;
