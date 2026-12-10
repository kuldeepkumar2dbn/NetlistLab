import { isSupabaseConfigured, supabase } from './supabase';
import { getAuthenticatedUserId } from './auth-session';

export type NotificationType = 'star' | 'comment' | 'replication' | 'system';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

const LOCAL_NOTIFICATIONS_KEY = 'netlistlab_notifications_v1';

const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'demo-notif-1',
    type: 'star',
    title: 'New star on your ESP32-S3 build',
    message: 'Maya Lin starred Smart Home ESP32 Energy & Relay Node.',
    link: '/projects/smart-home-esp32-energy-node',
    isRead: false,
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-notif-2',
    type: 'comment',
    title: 'New comment on Wokwi simulation',
    message: 'Rohan Kulkarni asked about GPIO pull-up values in your ESP32 Solar Weather Station.',
    link: '/projects/esp32-solar-weather-station',
    isRead: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-notif-3',
    type: 'replication',
    title: 'Someone replicated your build',
    message: 'A maker logged "I Built This" on Smart Home ESP32 Energy & Relay Node.',
    link: '/projects/smart-home-esp32-energy-node',
    isRead: true,
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-notif-4',
    type: 'system',
    title: 'Hardware Showcase Challenge',
    message: 'Submit your ESP32 or Arduino build before Dec 31 to earn a Featured Build badge.',
    link: '/news',
    isRead: true,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function readLocalNotifications(): NotificationItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_NOTIFICATIONS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_NOTIFICATIONS_KEY, JSON.stringify(DEMO_NOTIFICATIONS));
      return DEMO_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw) as NotificationItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEMO_NOTIFICATIONS;
  } catch {
    return DEMO_NOTIFICATIONS;
  }
}

function writeLocalNotifications(items: NotificationItem[]) {
  try {
    localStorage.setItem(LOCAL_NOTIFICATIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchNotifications(_userId?: string): Promise<NotificationItem[]> {
  void _userId;
  const authUserId = await getAuthenticatedUserId();
  if (isSupabaseConfigured && supabase && authUserId) {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, title, message, link, is_read, created_at')
      .eq('user_id', authUserId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: row.id as string,
        type: (row.type as NotificationType) || 'system',
        title: row.title as string,
        message: row.message as string,
        link: (row.link as string) || '/',
        isRead: Boolean(row.is_read),
        createdAt: row.created_at as string,
      }));
    }
  }

  return readLocalNotifications();
}

export async function markNotificationRead(
  notificationId: string,
  _userId?: string,
): Promise<void> {
  void _userId;
  const authUserId = await getAuthenticatedUserId();
  if (isSupabaseConfigured && supabase && authUserId && !notificationId.startsWith('demo-')) {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', authUserId);
  }

  const next = readLocalNotifications().map((item) =>
    item.id === notificationId ? { ...item, isRead: true } : item,
  );
  writeLocalNotifications(next);
}

export async function markAllNotificationsRead(_userId?: string): Promise<void> {
  void _userId;
  const authUserId = await getAuthenticatedUserId();
  if (isSupabaseConfigured && supabase && authUserId) {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', authUserId)
      .eq('is_read', false);
  }

  const next = readLocalNotifications().map((item) => ({ ...item, isRead: true }));
  writeLocalNotifications(next);
}
