// Notifications API — backed by Convex
import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexReactClient(convexUrl);

const notificationsApi = {
  getMyNotifications: anyApi.notifications.getMyNotifications,
  getUnreadCount: anyApi.notifications.getUnreadCount,
  createNotification: anyApi.notifications.createNotification,
  createNotificationsForUsers: anyApi.notifications.createNotificationsForUsers,
  markAsRead: anyApi.notifications.markAsRead,
  markAllAsRead: anyApi.notifications.markAllAsRead,
};

export interface Notification {
  id: string;
  _id: string;
  user_id: string;
  type: 'meeting_scheduled' | 'meeting_updated' | 'meeting_cancelled' | 'task_assigned' | 'message' | 'other';
  title: string;
  message: string;
  related_id: string | null;
  related_type: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CreateNotificationInput {
  user_id: string;
  type: Notification['type'];
  title: string;
  message: string;
  related_id?: string;
  related_type?: string;
}

export async function createNotification(input: CreateNotificationInput): Promise<Notification> {
  const id = await convex.mutation(notificationsApi.createNotification, {
    user_id: input.user_id,
    type: input.type,
    title: input.title,
    message: input.message,
    related_id: input.related_id,
    related_type: input.related_type,
  });
  return { _id: id as string, id: id as string, ...input, is_read: false, created_at: new Date().toISOString() } as Notification;
}

export async function createNotificationsForUsers(
  userIds: string[],
  notificationData: Omit<CreateNotificationInput, 'user_id'>
): Promise<Notification[]> {
  if (userIds.length === 0) return [];
  const ids = (await convex.mutation(notificationsApi.createNotificationsForUsers, {
    user_ids: userIds,
    type: notificationData.type,
    title: notificationData.title,
    message: notificationData.message,
    related_id: notificationData.related_id,
    related_type: notificationData.related_type,
  })) as string[];
  return ids.map((id: string, i: number) => ({
    _id: id,
    id,
    user_id: userIds[i],
    ...notificationData,
    is_read: false,
    created_at: new Date().toISOString(),
  })) as Notification[];
}

export async function getUserNotifications(limit: number = 50): Promise<Notification[]> {
  const data = await convex.query(notificationsApi.getMyNotifications, { limit });
  return ((data ?? []) as any[]).map((n: any) => ({ ...n, id: n._id })) as Notification[];
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await convex.mutation(notificationsApi.markAsRead, { id: notificationId as any });
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await convex.mutation(notificationsApi.markAllAsRead, {});
}

export async function getUnreadNotificationCount(): Promise<number> {
  return (await convex.query(notificationsApi.getUnreadCount, {})) as number;
}
