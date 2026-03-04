import { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";
import type {
  ProjectTask,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  TaskSort,
  TaskGroupBy,
} from "@/lib/types/project-tasks";

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexReactClient(convexUrl);

/**
 * Get all tasks for a project with optional filtering, sorting, and grouping
 */
export async function getProjectTasks(
  projectId: string,
  filters?: TaskFilters,
  sort?: TaskSort,
  groupBy?: TaskGroupBy
): Promise<ProjectTask[]> {
  // Server-side filtering/sorting not yet implemented; delegate to Convex query
  const tasks = await convex.query(anyApi.projectTasks.getProjectTasks, {
    projectId,
  } as any);

  // Client-side fallback for now to preserve existing behavior shape.
  let result = tasks as any[];

  if (filters) {
    result = result.filter((task) => {
      if (filters.status && filters.status.length > 0 && !filters.status.includes(task.status)) {
        return false;
      }
      if (filters.priority && filters.priority.length > 0 && !filters.priority.includes(task.priority_label ?? task.priority)) {
        return false;
      }
      if (filters.assigned_to && filters.assigned_to.length > 0 && !filters.assigned_to.includes(task.assigned_to)) {
        return false;
      }
      if (filters.assigned_team && filters.assigned_team.length > 0 && !filters.assigned_team.includes(task.assigned_team)) {
        return false;
      }
      if (filters.sprint && filters.sprint.length > 0 && !filters.sprint.includes(task.sprint)) {
        return false;
      }
      if (filters.milestone && filters.milestone.length > 0 && !filters.milestone.includes(task.milestone)) {
        return false;
      }
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const inTitle = task.title?.toLowerCase().includes(search);
        const inDescription = task.description?.toLowerCase().includes(search);
        if (!inTitle && !inDescription) return false;
      }
      if (filters.tags && filters.tags.length > 0) {
        const taskTags: string[] = task.tags ?? [];
        if (!filters.tags.some((t) => taskTags.includes(t))) return false;
      }
      if (filters.labels && filters.labels.length > 0) {
        const taskLabels: string[] = task.labels ?? [];
        if (!filters.labels.some((l) => taskLabels.includes(l))) return false;
      }
      return true;
    });
  }

  if (sort) {
    result = [...result].sort((a, b) => {
      const dir = sort.direction === "asc" ? 1 : -1;
      if (sort.field === "priority") {
        return (a.priority_label ?? a.priority).localeCompare(b.priority_label ?? b.priority) * dir;
      }
      if (sort.field === "task_number") {
        return ((a.task_number ?? 0) - (b.task_number ?? 0)) * dir;
      }
      const av = a[sort.field];
      const bv = b[sort.field];
      if (av === bv) return 0;
      if (av == null) return -1 * dir;
      if (bv == null) return 1 * dir;
      return (av > bv ? 1 : -1) * dir;
    });
  } else {
    result = [...result].sort((a, b) => {
      if ((a.task_number ?? 0) !== (b.task_number ?? 0)) {
        return (a.task_number ?? 0) - (b.task_number ?? 0);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }

  return result as ProjectTask[];
}

/**
 * Get a single task by ID
 */
export async function getProjectTaskById(taskId: string): Promise<ProjectTask | null> {
  const task = await convex.query(anyApi.projectTasks.getProjectTaskById as any, { taskId });
  return (task as ProjectTask | null) ?? null;
}

/**
 * Create a new task
 */
export async function createProjectTask(input: CreateTaskInput): Promise<ProjectTask> {
  const task = await convex.mutation(anyApi.projectTasks.createProjectTask as any, {
    project_id: input.project_id,
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    due_date: input.due_date,
    start_date: input.start_date,
    assigned_to: input.assigned_to,
    assigned_team: input.assigned_team,
    tags: input.tags,
    labels: input.labels,
    sprint: input.sprint,
    milestone: input.milestone,
    estimated_hours: input.estimated_hours,
    supporting_links: input.supporting_links,
  } as any);

  return task as ProjectTask;
}

/**
 * Update a task
 */
export async function updateProjectTask(taskId: string, input: UpdateTaskInput): Promise<ProjectTask> {
  const task = await convex.mutation(anyApi.projectTasks.updateProjectTask as any, {
    taskId,
    patch: {
      ...input,
    } as any,
  });
  return task as ProjectTask;
}

/**
 * Delete a task
 */
export async function deleteProjectTask(taskId: string): Promise<void> {
  await convex.mutation(anyApi.projectTasks.deleteProjectTask as any, { taskId });
}

/**
 * Update task order (for drag and drop)
 */
export async function updateTaskOrder(taskIds: string[]): Promise<void> {
  // Placeholder: you could implement a dedicated Convex mutation to batch-update order_index.
  // For now this is a no-op so existing callers don't break at compile time.
  console.warn("updateTaskOrder is not yet implemented in Convex backend.");
}

/**
 * Enrich tasks with user information (assignee and creator)
 */
async function enrichTasksWithUsers(tasks: ProjectTask[]): Promise<ProjectTask[]> {
  return tasks;
}

/**
 * Enrich tasks with comments
 */
async function enrichTasksWithComments(tasks: ProjectTask[]): Promise<ProjectTask[]> {
  return tasks;
}

/**
 * Enrich tasks with custom properties
 */
async function enrichTasksWithCustomProperties(tasks: ProjectTask[]): Promise<ProjectTask[]> {
  return tasks;
}

/**
 * Get unique values for filters (sprints, milestones, tags, labels, teams)
 */
export async function getProjectTaskMetadata(projectId: string): Promise<{
  tags: string[];
  labels: string[];
  teams: string[];
}> {
  try {
    const result = await convex.query(anyApi.projectTasks.getProjectTaskMetadata as any, { projectId });
    return result as { tags: string[]; labels: string[]; teams: string[] };
  } catch (error) {
    console.error('Error fetching task metadata', error);
    return { tags: [], labels: [], teams: [] };
  }
}


