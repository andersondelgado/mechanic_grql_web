import { env } from '../config/env.config';

export interface PushAlertItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

type PushListener = (notifications: PushAlertItem[]) => void;

class GrqlNativePushService {
  private eventSource: EventSource | null = null;
  private connectedUserId: string | null = null;
  private notifications: PushAlertItem[] = [];
  private listeners: Set<PushListener> = new Set();
  private isConnected: boolean = false;

  public getNotifications(): PushAlertItem[] {
    return [...this.notifications];
  }

  public getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public subscribe(listener: PushListener): () => void {
    this.listeners.add(listener);
    listener(this.getNotifications());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const list = this.getNotifications();
    this.listeners.forEach(fn => fn(list));
  }

  public connectRealtimePush(userId: string, topic: string = 'alerts'): void {
    if (!userId || typeof window === 'undefined') return;
    if (this.connectedUserId === userId && this.eventSource) return;

    this.disconnect();
    this.connectedUserId = userId;

    const domain = env.apiUrl.replace(/\/+$/, '') || 'https://db-grql.com';
    const baseUrl = `${domain}/api/secure-rQL`;
    const encToken = encodeURIComponent(env.apiKey || '');
    const sseUrl = `${baseUrl}/push-stream?user_id=${encodeURIComponent(userId)}&topic=${encodeURIComponent(topic)}&platform=web&token=${encToken}`;

    try {
      this.eventSource = new EventSource(sseUrl);

      this.eventSource.addEventListener('connected', () => {
        this.isConnected = true;
        console.log('[gRQL Push Taller 360] Conectado exitosamente al hub SSE');
        this.notifyListeners();
      });

      this.eventSource.addEventListener('push', (e: any) => {
        try {
          const payload = JSON.parse(e.data);
          const title = payload?.notification?.title || payload?.title || 'Notificación Taller 360';
          const body = payload?.notification?.body || payload?.body || '';
          if (title || body) {
            this.handleIncoming(title, body, payload?.data);
          }
        } catch (err) {
          console.warn('[gRQL Push Taller 360] Error procesando push:', err);
        }
      });

      this.eventSource.onmessage = (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          const title = payload?.notification?.title || payload?.title;
          const body = payload?.notification?.body || payload?.body;
          if (title && body) {
            this.handleIncoming(title, body, payload?.data);
          }
        } catch { }
      };

      this.eventSource.onerror = () => {
        this.isConnected = false;
        this.notifyListeners();
      };
    } catch (err) {
      console.warn('[gRQL Push Taller 360] Error iniciando SSE:', err);
    }
  }

  private handleIncoming(title: string, body: string, data?: any): void {
    const alert: PushAlertItem = {
      id: 'notif_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
      title,
      body,
      timestamp: new Date().toISOString(),
      read: false,
      data
    };

    this.notifications = [alert, ...this.notifications];
    this.notifyListeners();

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: '/favicon.ico' });
      } catch { }
    }
  }

  public markAsRead(id: string): void {
    this.notifications = this.notifications.map(n => n.id === id ? { ...n, read: true } : n);
    this.notifyListeners();
  }

  public markAllAsRead(): void {
    this.notifications = this.notifications.map(n => ({ ...n, read: true }));
    this.notifyListeners();
  }

  public clearAll(): void {
    this.notifications = [];
    this.notifyListeners();
  }

  public disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.connectedUserId = null;
    this.isConnected = false;
    this.notifyListeners();
  }
}

export const grqlPushService = new GrqlNativePushService();
