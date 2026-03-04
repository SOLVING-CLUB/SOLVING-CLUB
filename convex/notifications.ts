import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Queries ────────────────────────────────────

export const getMyNotifications = query({
    args: { limit: v.optional(v.number()) },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const all = await ctx.db
            .query("notifications")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .order("desc")
            .collect();

        const limit = args.limit ?? 50;
        return all.slice(0, limit);
    },
});

export const getUnreadCount = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return 0;

        const unread = await ctx.db
            .query("notifications")
            .withIndex("by_user_read", (q) =>
                q.eq("user_id", identity.subject).eq("is_read", false)
            )
            .collect();

        return unread.length;
    },
});

// ── Mutations ──────────────────────────────────

export const createNotification = mutation({
    args: {
        user_id: v.string(),
        type: v.string(),
        title: v.string(),
        message: v.string(),
        related_id: v.optional(v.string()),
        related_type: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        return await ctx.db.insert("notifications", {
            ...args,
            is_read: false,
            created_at: new Date().toISOString(),
        });
    },
});

export const createNotificationsForUsers = mutation({
    args: {
        user_ids: v.array(v.string()),
        type: v.string(),
        title: v.string(),
        message: v.string(),
        related_id: v.optional(v.string()),
        related_type: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const now = new Date().toISOString();
        const ids = await Promise.all(
            args.user_ids.map((uid) =>
                ctx.db.insert("notifications", {
                    user_id: uid,
                    type: args.type,
                    title: args.title,
                    message: args.message,
                    related_id: args.related_id,
                    related_type: args.related_type,
                    is_read: false,
                    created_at: now,
                })
            )
        );
        return ids;
    },
});

export const markAsRead = mutation({
    args: { id: v.id("notifications") },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, { is_read: true });
    },
});

export const markAllAsRead = mutation({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const unread = await ctx.db
            .query("notifications")
            .withIndex("by_user_read", (q) =>
                q.eq("user_id", identity.subject).eq("is_read", false)
            )
            .collect();

        await Promise.all(unread.map((n) => ctx.db.patch(n._id, { is_read: true })));
    },
});
