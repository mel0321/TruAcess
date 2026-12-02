import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { IconBell } from './Icons';
import api from '../services/api';

type AppNotification = {
  id: number;
  type: 'ACCESSIBILITY_FEEDBACK' | 'ACCESSIBILITY_IMPROVEMENT';
  title: string;
  message: string;
  related_review_id: number | null;
  created_at: string;
  read_at: string | null;
};

export function NotificationCenter() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingNotificationId, setSavingNotificationId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get<{ notifications: AppNotification[]; unread_count: number }>('/notifications')
      .then(({ data }) => {
        if (!active) return;
        setNotifications(data.notifications);
        setUnreadCount(data.unread_count);
      })
      .catch((loadError: unknown) => {
        console.error('Erro ao carregar notificações:', loadError);
        if (active) setError('Não foi possível carregar as notificações.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [user?.id]);

  const markAsRead = async (notification: AppNotification) => {
    setError('');
    setSavingNotificationId(notification.id);
    try {
      await api.patch(`/notifications/${notification.id}/read`);
      setNotifications((current) => current.map((item) => item.id === notification.id
        ? { ...item, read_at: new Date().toISOString() }
        : item));
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (readError: unknown) {
      console.error('Erro ao marcar notificação como lida:', readError);
      setError('Não foi possível atualizar a notificação. Tente novamente.');
    } finally {
      setSavingNotificationId(null);
    }
  };

  return (
    <section className="notification-center" aria-labelledby="notification-center-title">
      <header className="notification-center-header">
        <div>
          <p>ATUALIZAÇÕES</p>
          <h2 id="notification-center-title">Notificações</h2>
        </div>
        <span className="notification-unread-count">
          {unreadCount ? `${unreadCount} não lida${unreadCount === 1 ? '' : 's'}` : 'Tudo em dia'}
        </span>
      </header>
      {error && <p className="notification-center-error" role="alert">{error}</p>}
      {loading ? (
        <p className="notification-center-empty" role="status">Carregando notificações...</p>
      ) : notifications.length ? (
        <div className="notification-list">
          {notifications.map((notification) => (
            <article className={`notification-item${notification.read_at ? ' is-read' : ''}`} key={notification.id}>
              <span className="notification-item-icon" aria-hidden="true"><IconBell width={18} height={18} /></span>
              <div className="notification-item-content">
                <div>
                  <strong>{notification.title}</strong>
                  <time dateTime={notification.created_at}>{new Date(notification.created_at).toLocaleDateString('pt-BR')}</time>
                </div>
                <p>{notification.message}</p>
              </div>
              {!notification.read_at && (
                <button type="button" disabled={savingNotificationId === notification.id} onClick={() => void markAsRead(notification)}>
                  {savingNotificationId === notification.id ? 'Marcando...' : 'Marcar como lida'}
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="notification-center-empty">Você não tem notificações por enquanto.</p>
      )}
    </section>
  );
}
