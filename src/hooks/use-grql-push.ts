import { useState, useEffect } from 'react';
import { grqlPushService, PushAlertItem } from '../services/grql-push.service';
import { useAuth } from './use-auth';

export function useGrqlPush() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<PushAlertItem[]>(grqlPushService.getNotifications());
  const [unreadCount, setUnreadCount] = useState<number>(grqlPushService.getUnreadCount());
  const [isConnected, setIsConnected] = useState<boolean>(grqlPushService.getIsConnected());

  useEffect(() => {
    const unsubscribe = grqlPushService.subscribe((list) => {
      setNotifications(list);
      setUnreadCount(list.filter(n => !n.read).length);
      setIsConnected(grqlPushService.getIsConnected());
    });

    if (user?.username) {
      grqlPushService.connectRealtimePush(user.username);
    }

    return () => {
      unsubscribe();
    };
  }, [user?.username]);

  return {
    notifications,
    unreadCount,
    isConnected,
    markAsRead: (id: string) => grqlPushService.markAsRead(id),
    markAllAsRead: () => grqlPushService.markAllAsRead(),
    clearAll: () => grqlPushService.clearAll()
  };
}
