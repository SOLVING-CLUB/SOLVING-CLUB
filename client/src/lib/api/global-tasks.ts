// Global Task Management API Functions — backed by Convex
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import type {
  GlobalTask,
  GlobalTaskCategory,
  GlobalTaskTag,
  GlobalTaskComment,
  GlobalTaskTimeEntry,
  CreateGlobalTaskData,
  UpdateGlobalTaskData,
  CreateGlobalTaskCategoryData,
  CreateGlobalTaskTagData,
  CreateGlobalTaskCommentData,
  CreateGlobalTaskTimeEntryData,
  GlobalTaskFilters,
  GlobalTaskSortOptions,
} from '@/lib/types/global-tasks';

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexHttpClient(convexUrl);


// ── Global Tasks CRUD ──────────────────────────────────────────────────────

export async function getGlobalTasks(
  filters?: GlobalTaskFilters,
  sort?: GlobalTaskSortOptions,
): Promise<{ data: GlobalTask[]; count: number; error: any }> {
  try {
    let result: any[] = (await convex.query(anyApi.globalTasks.getGlobalTasks as any, {})) as any[];

    if (filters) {
      result = result.filter((task) => {
        if (filters.status?.length && !filters.status.includes(task.status)) return false;
        if (filters.priority?.length && !filters.priority.includes(task.priority)) return false;
        if (filters.assigned_to?.length && !filters.assigned_to.includes(task.assigned_to)) return false;
        if (filters.created_by?.length && !filters.created_by.includes(task.created_by)) return false;
        if (filters.is_recurring !== undefined && task.is_recurring !== filters.is_recurring) return false;
        if (filters.search) {
          const s = filters.search.toLowerCase();
          if (!task.title?.toLowerCase().includes(s) && !task.description?.toLowerCase().includes(s)) return false;
        }
        if (filters.due_date_from && task.due_date && task.due_date < filters.due_date_from) return false;
        if (filters.due_date_to && task.due_date && task.due_date > filters.due_date_to) return false;
        return true;
      });
    }

    if (sort) {
      result = [...result].sort((a, b) => {
        const dir = sort.direction === 'asc' ? 1 : -1;
        const av = (a as any)[sort.field];
        const bv = (b as any)[sort.field];
        if (av === bv) return 0;
        if (av == null) return -dir;
        if (bv == null) return dir;
        return (av > bv ? 1 : -1) * dir;
      });
    } else {
      result = [...result].sort((a, b) => b.created_at.localeCompare(a.created_at));
    }

    return { data: result as GlobalTask[], count: result.length, error: null };
  } catch (error) {
    console.error('Error in getGlobalTasks:', error);
    return { data: [], count: 0, error };
  }
}

export async function getGlobalTaskById(id: string): Promise<{ data: GlobalTask | null; error: any }> {
  try {
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskById as any, { id: id as any });
    return { data: data as GlobalTask | null, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

export async function createGlobalTask(taskData: CreateGlobalTaskData): Promise<{ data: GlobalTask | null; error: any }> {
  try {
    const { tag_ids, ...rest } = taskData as any;
    const id = await convex.mutation(anyApi.globalTasks.createGlobalTask as any, { ...rest, tag_ids: tag_ids ?? [] } as any);
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskById as any, { id: id as any });
    return { data: data as GlobalTask | null, error: null };
  } catch (error) {
    console.error('Error in createGlobalTask:', error);
    return { data: null, error };
  }
}

export async function updateGlobalTask(id: string, taskData: UpdateGlobalTaskData): Promise<{ data: GlobalTask | null; error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.updateGlobalTask as any, { id: id as any, ...taskData as any });
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskById as any, { id: id as any });
    return { data: data as GlobalTask | null, error: null };
  } catch (error) {
    console.error('Error in updateGlobalTask:', error);
    return { data: null, error };
  }
}

export async function deleteGlobalTask(id: string): Promise<{ error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.deleteGlobalTask as any, { id: id as any });
    return { error: null };
  } catch (error) {
    return { error };
  }
}

// ── Categories ──────────────────────────────────────────────────────────────

export async function getGlobalTaskCategories(): Promise<{ data: GlobalTaskCategory[]; error: any }> {
  try {
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskCategories as any, {});
    return { data: data as GlobalTaskCategory[], error: null };
  } catch (error) {
    return { data: [], error };
  }
}

export async function createGlobalTaskCategory(categoryData: CreateGlobalTaskCategoryData): Promise<{ data: GlobalTaskCategory | null; error: any }> {
  try {
    const id = await convex.mutation(anyApi.globalTasks.createGlobalTaskCategory as any, categoryData as any);
    return { data: { _id: id, ...categoryData } as any, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

export async function updateGlobalTaskCategory(id: string, data: Partial<CreateGlobalTaskCategoryData>): Promise<{ data: GlobalTaskCategory | null; error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.updateGlobalTaskCategory as any, { id: id as any, ...data } as any);
    return { data: null, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

export async function deleteGlobalTaskCategory(id: string): Promise<{ error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.deleteGlobalTaskCategory as any, { id: id as any });
    return { error: null };
  } catch (error) {
    return { error };
  }
}

// ── Tags ────────────────────────────────────────────────────────────────────

export async function getGlobalTaskTags(): Promise<{ data: GlobalTaskTag[]; error: any }> {
  try {
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskTags as any, {});
    return { data: data as GlobalTaskTag[], error: null };
  } catch (error) {
    return { data: [], error };
  }
}

export async function createGlobalTaskTag(tagData: CreateGlobalTaskTagData): Promise<{ data: GlobalTaskTag | null; error: any }> {
  try {
    const id = await convex.mutation(anyApi.globalTasks.createGlobalTaskTag as any, tagData as any);
    return { data: { _id: id, ...tagData } as any, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

export async function updateGlobalTaskTag(_id: string, _data: Partial<CreateGlobalTaskTagData>): Promise<{ data: GlobalTaskTag | null; error: any }> {
  return { data: null, error: null };
}

export async function deleteGlobalTaskTag(id: string): Promise<{ error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.deleteGlobalTaskTag as any, { id: id as any });
    return { error: null };
  } catch (error) {
    return { error };
  }
}

// ── Comments ────────────────────────────────────────────────────────────────

export async function getGlobalTaskComments(taskId: string): Promise<{ data: GlobalTaskComment[]; error: any }> {
  try {
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskComments as any, { task_id: taskId as any });
    return { data: data as GlobalTaskComment[], error: null };
  } catch (error) {
    return { data: [], error };
  }
}

export async function createGlobalTaskComment(taskId: string, commentData: CreateGlobalTaskCommentData): Promise<{ data: GlobalTaskComment | null; error: any }> {
  try {
    const id = await convex.mutation(anyApi.globalTasks.createGlobalTaskComment as any, {
      task_id: taskId as any,
      content: (commentData as any).content ?? (commentData as any).comment ?? '',
    });
    return { data: { _id: id } as any, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

// ── Time Entries ────────────────────────────────────────────────────────────

export async function getGlobalTaskTimeEntries(taskId: string): Promise<{ data: GlobalTaskTimeEntry[]; error: any }> {
  try {
    const data = await convex.query(anyApi.globalTasks.getGlobalTaskTimeEntries as any, { task_id: taskId as any });
    return { data: data as GlobalTaskTimeEntry[], error: null };
  } catch (error) {
    return { data: [], error };
  }
}

export async function createGlobalTaskTimeEntry(taskId: string, timeEntryData: CreateGlobalTaskTimeEntryData): Promise<{ data: GlobalTaskTimeEntry | null; error: any }> {
  try {
    const id = await convex.mutation(anyApi.globalTasks.createGlobalTaskTimeEntry as any, {
      task_id: taskId as any,
      ...(timeEntryData as any),
    });
    return { data: { _id: id } as any, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

export async function updateGlobalTaskTimeEntry(_id: string, _data: any): Promise<{ data: any; error: any }> {
  return { data: null, error: null };
}

export async function deleteGlobalTaskTimeEntry(id: string): Promise<{ error: any }> {
  try {
    await convex.mutation(anyApi.globalTasks.deleteGlobalTaskTimeEntry as any, { id: id as any });
    return { error: null };
  } catch (error) {
    return { error };
  }
}

// ── Stubs ────────────────────────────────────────────────────────────────────

export async function getUserTaskPreferences(): Promise<{ data: any | null; error: any }> {
  return { data: null, error: null };
}

export async function updateUserTaskPreferences(_preferences: any): Promise<{ data: any; error: any }> {
  return { data: null, error: null };
}

export async function getGlobalTaskAnalytics(): Promise<{ data: any; error: any }> {
  return { data: null, error: null };
}

export async function getKanbanBoard(): Promise<{ data: any | null; error: any }> {
  return { data: null, error: null };
}

export async function getCalendarEvents(
  _startDate: string,
  _endDate: string
): Promise<{ data: any[]; error: any }> {
  return { data: [], error: null };
}

export async function getGanttChart(): Promise<{ data: any | null; error: any }> {
  return { data: null, error: null };
}
