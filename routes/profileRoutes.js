import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import authenticate from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validateMiddleware.js';
import { updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', getProfile);
router.patch('/', validateBody(updateProfileSchema), updateProfile);

export default router;
