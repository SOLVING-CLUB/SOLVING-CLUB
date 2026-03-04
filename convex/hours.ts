import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getMyHours = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        return await ctx.db
            .query("calendar_availability")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .collect();
    },
});

// Alias used by HoursPage
export const getMyAvailability = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        return await ctx.db
            .query("calendar_availability")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .order("asc")
            .collect();
    },
});

export const createAvailability = mutation({
    args: {
        date: v.optional(v.string()),
        start_time: v.string(),
        end_time: v.string(),
        title: v.optional(v.string()),
        availability_type: v.optional(v.string()),
        notes: v.optional(v.string()),
        day_of_week: v.optional(v.number()),
        is_available: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("calendar_availability", {
            ...args,
            user_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

export const addAvailability = mutation({
    args: {
        day_of_week: v.optional(v.number()),
        date: v.optional(v.string()),
        start_time: v.string(),
        end_time: v.string(),
        is_available: v.optional(v.boolean()),
        notes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("calendar_availability", {
            ...args,
            user_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

export const updateAvailability = mutation({
    args: {
        id: v.id("calendar_availability"),
        day_of_week: v.optional(v.number()),
        date: v.optional(v.string()),
        start_time: v.optional(v.string()),
        end_time: v.optional(v.string()),
        title: v.optional(v.string()),
        availability_type: v.optional(v.string()),
        is_available: v.optional(v.boolean()),
        notes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });
    },
});

export const deleteAvailability = mutation({
    args: { id: v.id("calendar_availability") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});

