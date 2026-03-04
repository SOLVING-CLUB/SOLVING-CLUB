import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getMyLearnings = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        return await ctx.db
            .query("learnings")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .order("desc")
            .collect();
    },
});

export const createLearning = mutation({
    args: {
        title: v.string(),
        description: v.optional(v.string()),
        content: v.optional(v.string()),
        url: v.optional(v.string()),
        tags: v.optional(v.array(v.string())),
        category: v.optional(v.string()),
        difficulty: v.optional(v.string()),
        estimated_time: v.optional(v.number()),
        rating: v.optional(v.number()),
        completed: v.optional(v.boolean()),
        is_public: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("learnings", {
            ...args,
            user_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

export const toggleComplete = mutation({
    args: {
        id: v.id("learnings"),
        completed: v.boolean(),
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, {
            completed: args.completed,
            updated_at: new Date().toISOString(),
        });
    },
});

export const updateLearning = mutation({
    args: {
        id: v.id("learnings"),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        content: v.optional(v.string()),
        url: v.optional(v.string()),
        tags: v.optional(v.array(v.string())),
        category: v.optional(v.string()),
        difficulty: v.optional(v.string()),
        estimated_time: v.optional(v.number()),
        rating: v.optional(v.number()),
        completed: v.optional(v.boolean()),
        is_public: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });
    },
});

export const deleteLearning = mutation({
    args: { id: v.id("learnings") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});

