import db from '../../database/connection.js';
import { AppError } from '../middlewares/error.middleware.js';

export async function listMyNotifications(req, res, next) {
  try {
    const [notifications, unreadCount] = await Promise.all([
      db('notifications')
        .select('id', 'type', 'title', 'message', 'related_review_id', 'created_at', 'read_at')
        .where({ user_id: req.user.id })
        .orderBy('created_at', 'desc')
        .limit(30),
      db('notifications')
        .where({ user_id: req.user.id })
        .whereNull('read_at')
        .count({ count: 'id' })
        .first()
    ]);

    return res.status(200).json({
      notifications,
      unread_count: Number(unreadCount?.count || 0)
    });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await db('notifications')
      .where({ id: req.params.id, user_id: req.user.id })
      .first();

    if (!notification) {
      throw new AppError('Notificação não encontrada.', 404);
    }

    if (!notification.read_at) {
      await db('notifications')
        .where({ id: notification.id, user_id: req.user.id })
        .update({ read_at: db.fn.now() });
    }

    return res.status(200).json({ message: 'Notificação marcada como lida.' });
  } catch (error) {
    next(error);
  }
}
