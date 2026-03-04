import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getMyFinancialRecords = query({
    args: { project_id: v.optional(v.string()) },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return [];
        const all = await ctx.db
            .query("financial_records")
            .withIndex("by_user", (q) => q.eq("user_id", identity.subject))
            .order("desc")
            .collect();
        if (args.project_id) {
            return all.filter((r) => r.project_id === args.project_id);
        }
        return all;
    },
});

export const createFinancialRecord = mutation({
    args: {
        type: v.string(),
        amount: v.number(),
        currency: v.optional(v.string()),
        description: v.optional(v.string()),
        category: v.optional(v.string()),
        date: v.string(),
        project_id: v.optional(v.string()),
        is_paid: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");
        const now = new Date().toISOString();
        return await ctx.db.insert("financial_records", {
            ...args,
            user_id: identity.subject,
            created_at: now,
            updated_at: now,
        });
    },
});

export const updateFinancialRecord = mutation({
    args: {
        id: v.id("financial_records"),
        type: v.optional(v.string()),
        amount: v.optional(v.number()),
        description: v.optional(v.string()),
        category: v.optional(v.string()),
        date: v.optional(v.string()),
        is_paid: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });
    },
});

export const deleteFinancialRecord = mutation({
    args: { id: v.id("financial_records") },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.id);
    },
});
