import { useQuery, useMutation } from 'convex/react';
import { anyApi } from 'convex/server';
import type { Notification } from '@/lib/api/notifications';

export function useNotifications(limit = 20) {
  const notifications = useQuery(anyApi.notifications.getMyNotifications as any, { limit }) as Notification[] | undefined;
  const unreadCount = useQuery(anyApi.notifications.getUnreadCount as any, {}) as number | undefined;

  const markAsReadMutation = useMutation(anyApi.notifications.markAsRead as any);
  const markAllAsReadMutation = useMutation(anyApi.notifications.markAllAsRead as any);

  const markAsRead = async (id: string) => {
    await markAsReadMutation({ id: id as any });
  };

  const markAllAsRead = async () => {
    await markAllAsReadMutation({});
  };

  return {
    notifications: (notifications ?? []).map((n: any) => ({ ...n, id: n._id })) as Notification[],
    unreadCount: unreadCount ?? 0,
    loading: notifications === undefined,
    markAsRead,
    markAllAsRead,
  };
}
