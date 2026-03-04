import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Clients ────────────────────────────────────

export const getMyClients = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        return await ctx.db
            .query("clients")
            .withIndex("by_owner", (q) => q.eq("owner_id", identity.subject))
            .order("asc")
            .collect();
    },
});

export const createClient = mutation({
    args: {
        name: v.string(),
        email: v.optional(v.string()),
        company: v.optional(v.string()),
        phone: v.optional(v.string()),
        notes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("clients", {
            ...args,
            owner_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

// ── Projects ────────────────────────────────────

export const getMyProjects = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];

        // Projects owned by me
        const owned = await ctx.db
            .query("projects")
            .withIndex("by_owner", (q) => q.eq("owner_id", identity.subject))
            .order("desc")
            .collect();

        // Projects where I'm a member
        const memberships = await ctx.db
            .query("project_members")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .collect();

        const memberProjectIds = memberships
            .map((m) => m.project_id)
            .filter((pid) => !owned.find((o) => o._id === pid));

        const memberProjects = await Promise.all(memberProjectIds.map((id) => ctx.db.get(id)));

        const all = [
            ...owned,
            ...memberProjects.filter(Boolean),
        ];

        // Deduplicate
        const seen = new Set<string>();
        return all.filter((p) => {
            if (!p || seen.has(p._id)) return false;
            seen.add(p._id);
            return true;
        });
    },
});

export const getAllProjects = query({
    args: {},
    handler: async (ctx) => {
        return await ctx.db.query("projects").order("desc").collect();
    },
});

export const getProjectById = query({
    args: { id: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id as any);
    },
});

export const getProjectMembers = query({
    args: { project_id: v.id("projects") },
    handler: async (ctx, args) => {
        const members = await ctx.db
            .query("project_members")
            .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
            .collect();

        // Enrich with profiles
        const enriched = await Promise.all(
            members.map(async (m) => {
                const profile = await ctx.db
                    .query("profiles")
                    .withIndex("by_user", (q) => q.eq("user_id", m.user_id))
                    .first();
                return { ...m, profile: profile ?? null };
            })
        );
        return enriched;
    },
});

export const getProjectTaskCount = query({
    args: { project_id: v.string() },
    handler: async (ctx, args) => {
        const tasks = await ctx.db
            .query("project_tasks")
            .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
            .collect();
        return tasks.length;
    },
});

export const createProject = mutation({
    args: {
        name: v.string(),
        description: v.optional(v.string()),
        status: v.string(),
        client_id: v.optional(v.string()),
        client_name: v.optional(v.string()),
        client_email: v.optional(v.string()),
        client_company: v.optional(v.string()),
        client_phone: v.optional(v.string()),
        client_notes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const now = new Date().toISOString();
        const projectId = await ctx.db.insert("projects", {
            ...args,
            owner_id: identity.subject,
            created_at: now,
            updated_at: now,
        });

        // Add owner as member
        await ctx.db.insert("project_members", {
            project_id: projectId,
            user_id: identity.subject,
            role: "owner",
            created_at: now,
        });

        return projectId;
    },
});

export const updateProject = mutation({
    args: {
        id: v.id("projects"),
        name: v.optional(v.string()),
        description: v.optional(v.string()),
        status: v.optional(v.string()),
        client_name: v.optional(v.string()),
        client_email: v.optional(v.string()),
        client_company: v.optional(v.string()),
        client_phone: v.optional(v.string()),
        client_notes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });
    },
});

export const deleteProject = mutation({
    args: { id: v.id("projects") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});

export const addProjectMember = mutation({
    args: {
        project_id: v.id("projects"),
        user_id: v.string(),
        role: v.string(),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("project_members")
            .withIndex("by_project_user", (q) =>
                q.eq("project_id", args.project_id).eq("user_id", args.user_id)
            )
            .first();
        if (existing) return existing._id;

        return await ctx.db.insert("project_members", {
            ...args,
            created_at: new Date().toISOString(),
        });
    },
});

export const removeProjectMember = mutation({
    args: {
        project_id: v.id("projects"),
        user_id: v.string(),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("project_members")
            .withIndex("by_project_user", (q) =>
                q.eq("project_id", args.project_id).eq("user_id", args.user_id)
            )
            .first();
        if (existing) await ctx.db.delete(existing._id);
    },
});
