import { Router } from 'express';
import {
  listDeals,
  createDeal,
  updateDealStage,
  deleteDeal,
  listPipelines,
  createPipeline,
  updatePipeline,
  setDefaultPipeline,
  deletePipeline,
} from './deal.controller.js';
import { authenticate } from '../../middleware/auth.js';
import { tenantContext } from '../../middleware/tenant.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/pipelines', listPipelines);
router.post('/pipelines', createPipeline);
router.patch('/pipelines/:id', updatePipeline);
router.patch('/pipelines/:id/default', setDefaultPipeline);
router.delete('/pipelines/:id', deletePipeline);

router.get('/', listDeals);
router.post('/', createDeal);
router.patch('/:id/stage', updateDealStage);
router.delete('/:id', deleteDeal);

export default router;
