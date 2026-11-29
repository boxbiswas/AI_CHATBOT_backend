import { Router } from 'express';
import {
  createConversation,
  deleteConversation,
  getConversationById,
  getConversationMessages,
  getUserConversations,
  updateConversation,
} from '../controllers/conversationController.js';
import authenticate from '../middlewares/authMiddleware.js';
import {
  objectIdParamSchema,
  validateBody,
  validateParams,
} from '../middlewares/validateMiddleware.js';
import {
  createConversationSchema,
  updateConversationSchema,
} from '../validators/conversationValidator.js';

const router = Router();
const idParamValidator = validateParams(objectIdParamSchema('id'));

router.use(authenticate);

router.post('/', validateBody(createConversationSchema), createConversation);
router.get('/', getUserConversations);
router.get('/:id', idParamValidator, getConversationById);
router.patch('/:id', idParamValidator, validateBody(updateConversationSchema), updateConversation);
router.delete('/:id', idParamValidator, deleteConversation);
router.get('/:id/messages', idParamValidator, getConversationMessages);

export default router;
