import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// Permission keys that mirror the previous Supabase RLS-based permission system.
// Role "admin" → all permissions.
// Role "member" → standard member permissions.
// Role "viewer" → read-only permissions.

const ADMIN_PERMISSIONS = [
    "dashboard.view",
    "profile.manage",
    "projects.view",
    "projects.manage",
    "project.view",
    "project.manage",
    "projects.settings",
    "hours.view",
    "learnings.manage",
    "financial.view",
    "global_tasks.manage",
    "admin.access",
];

const MEMBER_PERMISSIONS = [
    "dashboard.view",
    "profile.manage",
    "projects.view",
    "project.view",
    "hours.view",
    "learnings.manage",
    "global_tasks.manage",
];

const VIEWER_PERMISSIONS = [
    "dashboard.view",
    "profile.manage",
    "project.view",
    "hours.view",
];

function getPermissionsForRole(role: string | undefined): string[] {
    switch (role) {
        case "admin":
            return ADMIN_PERMISSIONS;
        case "member":
            return MEMBER_PERMISSIONS;
        default:
            return VIEWER_PERMISSIONS;
    }
}

// ── Queries ────────────────────────────────────

export const getMyProfile = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return null;

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();

        return profile ?? null;
    },
});

export const getProfileByUserId = query({
    args: { user_id: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", args.user_id))
            .first();
    },
});

export const getAllProfiles = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("profiles").collect();
    },
});

export const getMyPermissions = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();

        return getPermissionsForRole(profile?.role);
    },
});

export const isAdmin = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return false;

        const profile = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();

        return Boolean(profile?.is_admin || profile?.role === "admin");
    },
});

// ── Mutations ──────────────────────────────────

export const upsertMyProfile = mutation({
    args: {
        full_name: v.optional(v.string()),
        avatar_url: v.optional(v.string()),
        email: v.optional(v.string()),
        bio: v.optional(v.string()),
        phone: v.optional(v.string()),
        timezone: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const now = new Date().toISOString();
        const existing = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, { ...args, updated_at: now });
            return existing._id;
        } else {
            return await ctx.db.insert("profiles", {
                user_id: identity.subject,
                email: identity.email ?? args.email,
                ...args,
                role: "member",
                is_admin: false,
                created_at: now,
                updated_at: now,
            });
        }
    },
});

export const setUserRole = mutation({
    args: {
        user_id: v.string(),
        role: v.string(),
        is_admin: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        // Only admins can set roles
        const me = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();
        if (!me?.is_admin && me?.role !== "admin") {
            throw new Error("Unauthorized");
        }

        const target = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", args.user_id))
            .first();

        if (target) {
            await ctx.db.patch(target._id, {
                role: args.role,
                is_admin: args.is_admin ?? args.role === "admin",
                updated_at: new Date().toISOString(),
            });
        }
    },
});

// ── Profile-page mutations ──────────────────────

export const updateMyProfile = mutation({
    args: {
        full_name: v.optional(v.string()),
        avatar_url: v.optional(v.string()),
        career_focus: v.optional(v.string()),
        skills: v.optional(v.array(v.string())),
        experience: v.optional(v.string()),
        current_status: v.optional(v.string()),
        portfolio: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        const existing = await ctx.db
            .query("profiles")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .first();
        if (existing) {
            await ctx.db.patch(existing._id, { ...args, updated_at: now });
        } else {
            await ctx.db.insert("profiles", {
                user_id: identity.subject,
                ...args,
                role: "member",
                is_admin: false,
                created_at: now,
                updated_at: now,
            });
        }
    },
});

export const getMyProfileSections = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        return await ctx.db
            .query("profile_sections")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .collect();
    },
});

export const upsertMyProfileSection = mutation({
    args: {
        key: v.string(),
        title: v.string(),
        type: v.string(),
        position: v.number(),
        content: v.any(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        const existing = await ctx.db
            .query("profile_sections")
            .withIndex("by_user_key", (q) =>
                q.eq("user_id", identity.subject).eq("key", args.key)
            )
            .first();
        if (existing) {
            await ctx.db.patch(existing._id, {
                title: args.title,
                type: args.type,
                position: args.position,
                content: args.content,
                updated_at: now,
            });
            return existing._id;
        } else {
            return await ctx.db.insert("profile_sections", {
                user_id: identity.subject,
                key: args.key,
                title: args.title,
                type: args.type,
                position: args.position,
                content: args.content,
                created_at: now,
                updated_at: now,
            });
        }
    },
});

export const deleteMyProfileSection = mutation({
    args: { key: v.string() },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const existing = await ctx.db
            .query("profile_sections")
            .withIndex("by_user_key", (q) =>
                q.eq("user_id", identity.subject).eq("key", args.key)
            )
            .first();
        if (existing) {
            await ctx.db.delete(existing._id);
        }
    },
});

