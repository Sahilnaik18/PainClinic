import { Router } from 'express';
import { login, logout, me, registerAdmin } from '../controllers/authController.js';
import { requireAdminOrReception, requireAuth } from '../middleware/authMiddleware.js';
import { loginLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/login', loginLimiter, login);
router.get('/me', requireAuth, requireAdminOrReception, me);
router.post('/logout', requireAuth, logout);
router.post('/register-admin', requireAuth, requireAdminOrReception, registerAdmin);

export default router;
