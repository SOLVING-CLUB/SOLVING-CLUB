// Task Comments API — backed by Convex
import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';
import type { TaskComment } from '@/lib/types/project-tasks';

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexReactClient(convexUrl);

const commentsApi = {
  getTaskComments: anyApi.taskComments.getTaskComments,
  createTaskComment: anyApi.taskComments.createTaskComment,
  updateTaskComment: anyApi.taskComments.updateTaskComment,
  deleteTaskComment: anyApi.taskComments.deleteTaskComment,
};

export async function getTaskComments(taskId: string): Promise<TaskComment[]> {
  const data = await convex.query(commentsApi.getTaskComments, { task_id: taskId as any });
  return ((data ?? []) as any[]).map((c: any) => ({ ...c, id: c._id })) as TaskComment[];
}

export async function createTaskComment(taskId: string, comment: string): Promise<TaskComment> {
  const result = await convex.mutation(commentsApi.createTaskComment, {
    task_id: taskId as any,
    comment,
  }) as any;
  return { ...result, id: result._id } as TaskComment;
}

export async function updateTaskComment(commentId: string, comment: string): Promise<TaskComment> {
  await convex.mutation(commentsApi.updateTaskComment, { id: commentId as any, comment });
  return { id: commentId, _id: commentId, comment } as any;
}

export async function deleteTaskComment(commentId: string): Promise<void> {
  await convex.mutation(commentsApi.deleteTaskComment, { id: commentId as any });
}
