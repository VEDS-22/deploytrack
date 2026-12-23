import express from 'express';
import {
  createDeployment,
  getDeployments,
  getStats,
  getDeployment,
  updateDeployment,
  deleteDeployment,
} from '../controllers/deploymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // every deployment route needs a logged-in user

router.route('/').get(getDeployments).post(createDeployment);
router.get('/stats', getStats); // must be before '/:id'
router.route('/:id').get(getDeployment).put(updateDeployment).delete(deleteDeployment);

export default router;