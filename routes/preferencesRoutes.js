import { Router } from 'express';
import { updateThemePreference } from '../controllers/settingsController.js';
import authenticate from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { updateThemeSchema } from '../validators/settingsValidator.js';

const router = Router();

router.use(authenticate);

router.patch('/theme', validateBody(updateThemeSchema), updateThemePreference);

export default router;
