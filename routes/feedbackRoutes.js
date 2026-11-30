import { Router } from 'express';
import {
  createFeedback,
  getFeedback,
  updateFeedback,
} from '../controllers/feedbackController.js';
import authenticate from '../middlewares/authMiddleware.js';
import {
  objectIdParamSchema,
  validateBody,
  validateParams,
} from '../middlewares/validateMiddleware.js';
import {
  createFeedbackSchema,
  updateFeedbackSchema,
} from '../validators/feedbackValidator.js';

const router = Router();
const messageIdValidator = validateParams(objectIdParamSchema('messageId'));

router.use(authenticate);

router.post('/:messageId', messageIdValidator, validateBody(createFeedbackSchema), createFeedback);
router.patch('/:messageId', messageIdValidator, validateBody(updateFeedbackSchema), updateFeedback);
router.get('/:messageId', messageIdValidator, getFeedback);

export default router;
