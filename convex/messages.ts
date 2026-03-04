import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getProjectMessages = query({
    args: { project_id: v.string() },
    handler: async (ctx, args) => {
        const messages = await ctx.db
            .query("project_messages")
            .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
            .order("asc")
            .collect();

        // Enrich with profiles
        const enriched = await Promise.all(
            messages.map(async (m) => {
                const profile = await ctx.db
                    .query("profiles")
                    .withIndex("by_user", (q) => q.eq("user_id", m.user_id))
                    .first();
                return {
                    ...m,
                    user: {
                        full_name: profile?.full_name ?? null,
                        avatar_url: profile?.avatar_url ?? null,
                    },
                };
            })
        );
        return enriched;
    },
});

export const sendProjectMessage = mutation({
    args: {
        project_id: v.string(),
        content: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        return await ctx.db.insert("project_messages", {
            project_id: args.project_id,
            user_id: identity.subject,
            content: args.content,
            created_at: new Date().toISOString(),
        });
    },
});
