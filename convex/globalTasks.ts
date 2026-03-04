import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Categories ────────────────────────────────────

export const getGlobalTaskCategories = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("global_task_categories").order("asc").collect();
    },
});

export const createGlobalTaskCategory = mutation({
    args: {
        name: v.string(),
        color: v.optional(v.string()),
        description: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        return await ctx.db.insert("global_task_categories", {
            ...args,
            created_by: identity.subject,
            created_at: new Date().toISOString(),
        });
    },
});

export const updateGlobalTaskCategory = mutation({
    args: {
        id: v.id("global_task_categories"),
        name: v.optional(v.string()),
        color: v.optional(v.string()),
        description: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, patch);
    },
});

export const deleteGlobalTaskCategory = mutation({
    args: { id: v.id("global_task_categories") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});

// ── Tags ─────────────────────────────────────────

export const getGlobalTaskTags = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("global_task_tags").order("asc").collect();
    },
});

export const createGlobalTaskTag = mutation({
    args: { name: v.string(), color: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        return await ctx.db.insert("global_task_tags", {
            ...args,
            created_by: identity.subject,
            created_at: new Date().toISOString(),
        });
    },
});

export const deleteGlobalTaskTag = mutation({
    args: { id: v.id("global_task_tags") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});

// ── Global Tasks ──────────────────────────────────

export const getGlobalTasks = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const tasks = await ctx.db
            .query("global_tasks")
            .order("desc")
            .collect();

        // Enrich with category and tags
        const enriched = await Promise.all(
            tasks.map(async (task) => {
                const category = task.category_id
                    ? await ctx.db.get(task.category_id as any)
                    : null;

                const tagAssignments = await ctx.db
                    .query("global_task_tag_assignments")
                    .withIndex("by_task", (q) => q.eq("task_id", task._id))
                    .collect();

                const tags = await Promise.all(
                    tagAssignments.map((a) => ctx.db.get(a.tag_id))
                );

                return { ...task, category, tags: tags.filter(Boolean) };
            })
        );
        return enriched;
    },
});

export const getGlobalTaskById = query({
    args: { id: v.id("global_tasks") },
    handler: async (ctx, args) => {
        const task = await ctx.db.get(args.id);
        if (!task) return null;

        const category = task.category_id ? await ctx.db.get(task.category_id as any) : null;
        const tagAssignments = await ctx.db
            .query("global_task_tag_assignments")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();
        const tags = await Promise.all(tagAssignments.map((a) => ctx.db.get(a.tag_id)));
        const comments = await ctx.db
            .query("global_task_comments")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();
        const timeEntries = await ctx.db
            .query("global_task_time_entries")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();

        return { ...task, category, tags: tags.filter(Boolean), comments, timeEntries };
    },
});

export const createGlobalTask = mutation({
    args: {
        title: v.string(),
        description: v.optional(v.string()),
        status: v.optional(v.string()),
        priority: v.optional(v.string()),
        category_id: v.optional(v.string()),
        assigned_to: v.optional(v.string()),
        project_id: v.optional(v.string()),
        project_task_id: v.optional(v.string()),
        parent_task_id: v.optional(v.string()),
        due_date: v.optional(v.string()),
        start_date: v.optional(v.string()),
        is_recurring: v.optional(v.boolean()),
        recurrence_pattern: v.optional(v.string()),
        estimated_hours: v.optional(v.number()),
        tag_ids: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const { tag_ids, ...rest } = args;
        const now = new Date().toISOString();

        const taskId = await ctx.db.insert("global_tasks", {
            ...rest,
            status: rest.status ?? "todo",
            priority: rest.priority ?? "medium",
            created_by: identity.subject,
            created_at: now,
            updated_at: now,
        });

        // Assign tags
        if (tag_ids && tag_ids.length > 0) {
            for (const tagId of tag_ids) {
                await ctx.db.insert("global_task_tag_assignments", {
                    task_id: taskId,
                    tag_id: tagId as any,
                });
            }
        }

        return taskId;
    },
});

export const updateGlobalTask = mutation({
    args: {
        id: v.id("global_tasks"),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        status: v.optional(v.string()),
        priority: v.optional(v.string()),
        category_id: v.optional(v.string()),
        assigned_to: v.optional(v.string()),
        due_date: v.optional(v.string()),
        start_date: v.optional(v.string()),
        completed_at: v.optional(v.string()),
        is_recurring: v.optional(v.boolean()),
        estimated_hours: v.optional(v.number()),
        actual_hours: v.optional(v.number()),
        tag_ids: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const { id, tag_ids, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });

        if (tag_ids !== undefined) {
            // Remove existing
            const existing = await ctx.db
                .query("global_task_tag_assignments")
                .withIndex("by_task", (q) => q.eq("task_id", id))
                .collect();
            for (const a of existing) await ctx.db.delete(a._id);

            // Re-add
            for (const tagId of tag_ids) {
                await ctx.db.insert("global_task_tag_assignments", {
                    task_id: id,
                    tag_id: tagId as any,
                });
            }
        }
    },
});

export const deleteGlobalTask = mutation({
    args: { id: v.id("global_tasks") },
    handler: async (ctx, args) => {
        // Clean up related records
        const tags = await ctx.db
            .query("global_task_tag_assignments")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();
        for (const t of tags) await ctx.db.delete(t._id);

        const comments = await ctx.db
            .query("global_task_comments")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();
        for (const c of comments) await ctx.db.delete(c._id);

        const timeEntries = await ctx.db
            .query("global_task_time_entries")
            .withIndex("by_task", (q) => q.eq("task_id", args.id))
            .collect();
        for (const t of timeEntries) await ctx.db.delete(t._id);

        await ctx.db.delete(args.id);
    },
});

// ── Comments ──────────────────────────────────────

export const getGlobalTaskComments = query({
    args: { task_id: v.id("global_tasks") },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("global_task_comments")
            .withIndex("by_task", (q) => q.eq("task_id", args.task_id))
            .order("asc")
            .collect();
    },
});

export const createGlobalTaskComment = mutation({
    args: { task_id: v.id("global_tasks"), content: v.string() },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("global_task_comments", {
            ...args,
            user_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

// ── Time Entries ──────────────────────────────────

export const getGlobalTaskTimeEntries = query({
    args: { task_id: v.id("global_tasks") },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("global_task_time_entries")
            .withIndex("by_task", (q) => q.eq("task_id", args.task_id))
            .order("desc")
            .collect();
    },
});

export const createGlobalTaskTimeEntry = mutation({
    args: {
        task_id: v.id("global_tasks"),
        start_time: v.string(),
        end_time: v.optional(v.string()),
        hours: v.optional(v.number()),
        description: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        return await ctx.db.insert("global_task_time_entries", {
            ...args,
            user_id: identity.subject,
            created_at: new Date().toISOString(),
        });
    },
});

export const deleteGlobalTaskTimeEntry = mutation({
    args: { id: v.id("global_task_time_entries") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});
