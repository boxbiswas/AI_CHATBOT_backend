import { Router } from 'express';
import { getSettings, updateAssistantName } from '../controllers/settingsController.js';
import authenticate from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { updateAssistantNameSchema } from '../validators/settingsValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', getSettings);
router.patch('/assistant-name', validateBody(updateAssistantNameSchema), updateAssistantName);

export default router;
