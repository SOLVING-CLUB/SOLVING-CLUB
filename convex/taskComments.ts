import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Comments ────────────────────────────────────

export const getTaskComments = query({
    args: { task_id: v.id("project_tasks") },
    handler: async (ctx, args) => {
        const comments = await ctx.db
            .query("project_task_comments")
            .withIndex("by_task", (q) => q.eq("task_id", args.task_id))
            .order("asc")
            .collect();

        const enriched = await Promise.all(
            comments.map(async (c) => {
                const profile = await ctx.db
                    .query("profiles")
                    .withIndex("by_user", (q) => q.eq("user_id", c.user_id))
                    .first();
                return { ...c, user: profile ?? null };
            })
        );
        return enriched;
    },
});

export const createTaskComment = mutation({
    args: {
        task_id: v.id("project_tasks"),
        comment: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const now = new Date().toISOString();
        const id = await ctx.db.insert("project_task_comments", {
            task_id: args.task_id,
            user_id: identity.subject,
            comment: args.comment,
            created_at: now,
            updated_at: now,
        });

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();

        return { _id: id, user: profile ?? null };
    },
});

export const updateTaskComment = mutation({
    args: { id: v.id("project_task_comments"), comment: v.string() },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, {
            comment: args.comment,
            updated_at: new Date().toISOString(),
        });
    },
});

export const deleteTaskComment = mutation({
    args: { id: v.id("project_task_comments") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});
