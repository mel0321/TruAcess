import { Router } from 'express';
import { listMyNotifications, markNotificationRead } from '../controllers/notification.controller.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', listMyNotifications);
router.patch('/:id/read', markNotificationRead);

export default router;
