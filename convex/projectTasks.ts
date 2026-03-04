import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getProjectTasks = query({
  args: {
    projectId: v.string(),
  },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("project_tasks")
      .withIndex("by_project", (q) => q.eq("project_id", args.projectId))
      .order("asc")
      .collect();

    // For now, return raw tasks; enrichment can be added later.
    return tasks;
  },
});

export const getProjectTaskById = query({
  args: { taskId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.taskId as any);
  },
});

export const createProjectTask = mutation({
  args: {
    project_id: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    status: v.optional(v.string()),
    priority: v.optional(v.string()),
    due_date: v.optional(v.string()),
    start_date: v.optional(v.string()),
    assigned_to: v.optional(v.string()),
    assigned_team: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    labels: v.optional(v.array(v.string())),
    sprint: v.optional(v.string()),
    milestone: v.optional(v.string()),
    estimated_hours: v.optional(v.number()),
    supporting_links: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const now = new Date().toISOString();

    // Compute next task_number within project.
    const existing = await ctx.db
      .query("project_tasks")
      .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
      .order("desc")
      .take(1);

    const maxTaskNumber = existing[0]?.task_number ?? 0;

    const taskId = await ctx.db.insert("project_tasks", {
      ...args,
      status: args.status ?? "todo",
      priority: args.priority ?? "P2",
      priority_label: args.priority ?? "P2",
      created_by: identity.subject,
      created_at: now,
      updated_at: now,
      task_number: maxTaskNumber + 1,
    });

    const task = await ctx.db.get(taskId);
    return task;
  },
});

export const updateProjectTask = mutation({
  args: {
    taskId: v.string(),
    patch: v.object({
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      status: v.optional(v.string()),
      priority: v.optional(v.string()),
      due_date: v.optional(v.string()),
      start_date: v.optional(v.string()),
      assigned_to: v.optional(v.string()),
      assigned_team: v.optional(v.string()),
      tags: v.optional(v.array(v.string())),
      labels: v.optional(v.array(v.string())),
      sprint: v.optional(v.string()),
      milestone: v.optional(v.string()),
      estimated_hours: v.optional(v.number()),
      actual_hours: v.optional(v.number()),
      order_index: v.optional(v.number()),
      supporting_links: v.optional(v.array(v.string())),
    }),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.taskId as any);
    if (!existing) {
      throw new Error("Task not found");
    }

    const next: any = { ...existing, ...args.patch, updated_at: new Date().toISOString() };

    if (args.patch.priority !== undefined) {
      next.priority = args.patch.priority;
      next.priority_label = args.patch.priority;
    }

    await ctx.db.replace(args.taskId as any, next);
    return next;
  },
});

export const deleteProjectTask = mutation({
  args: { taskId: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.taskId as any);
  },
});

export const getProjectTaskMetadata = query({
  args: { projectId: v.string() },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("project_tasks")
      .withIndex("by_project", (q) => q.eq("project_id", args.projectId))
      .collect();

    const tags = new Set<string>();
    const labels = new Set<string>();
    const teams = new Set<string>();

    for (const task of tasks) {
      if (task.assigned_team) teams.add(task.assigned_team);
      (task.tags ?? []).forEach((t) => tags.add(t));
      (task.labels ?? []).forEach((l) => labels.add(l));
    }

    return {
      tags: Array.from(tags).sort(),
      labels: Array.from(labels).sort(),
      teams: Array.from(teams).sort(),
    };
  },
});

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("project_tasks").collect();
  },
});
