import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Custom Properties ────────────────────────────

export const getCustomProperties = query({
    args: { project_id: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("project_task_custom_properties")
            .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
            .order("asc")
            .collect();
    },
});

export const createCustomProperty = mutation({
    args: {
        project_id: v.string(),
        property_name: v.string(),
        property_type: v.string(),
        property_options: v.optional(v.array(v.string())),
        display_order: v.number(),
        is_required: v.boolean(),
    },
    handler: async (ctx, args) => {
        return await ctx.db.insert("project_task_custom_properties", {
            ...args,
            created_at: new Date().toISOString(),
        });
    },
});

export const updateCustomProperty = mutation({
    args: {
        id: v.id("project_task_custom_properties"),
        property_name: v.optional(v.string()),
        property_type: v.optional(v.string()),
        property_options: v.optional(v.array(v.string())),
        display_order: v.optional(v.number()),
        is_required: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const { id, ...patch } = args;
        await ctx.db.patch(id, patch);
    },
});

export const deleteCustomProperty = mutation({
    args: { id: v.id("project_task_custom_properties") },
    handler: async (ctx, args) => {
        // Delete all values too
        const values = await ctx.db
            .query("project_task_custom_values")
            .filter((q) => q.eq(q.field("property_id"), args.id))
            .collect();
        for (const v of values) await ctx.db.delete(v._id);
        await ctx.db.delete(args.id);
    },
});

// ── Custom Values ────────────────────────────────

export const getCustomValues = query({
    args: { task_id: v.id("project_tasks") },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("project_task_custom_values")
            .withIndex("by_task", (q) => q.eq("task_id", args.task_id))
            .collect();
    },
});

export const setCustomValue = mutation({
    args: {
        task_id: v.id("project_tasks"),
        property_id: v.id("project_task_custom_properties"),
        value_text: v.optional(v.string()),
        value_number: v.optional(v.number()),
        value_date: v.optional(v.string()),
        value_boolean: v.optional(v.boolean()),
        value_array: v.optional(v.array(v.any())),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("project_task_custom_values")
            .withIndex("by_task_property", (q) =>
                q.eq("task_id", args.task_id).eq("property_id", args.property_id)
            )
            .first();

        if (existing) {
            await ctx.db.patch(existing._id, {
                value_text: args.value_text,
                value_number: args.value_number,
                value_date: args.value_date,
                value_boolean: args.value_boolean,
                value_array: args.value_array,
            });
            return existing._id;
        } else {
            return await ctx.db.insert("project_task_custom_values", args);
        }
    },
});

export const deleteCustomValue = mutation({
    args: {
        task_id: v.id("project_tasks"),
        property_id: v.id("project_task_custom_properties"),
    },
    handler: async (ctx, args) => {
        const existing = await ctx.db
            .query("project_task_custom_values")
            .withIndex("by_task_property", (q) =>
                q.eq("task_id", args.task_id).eq("property_id", args.property_id)
            )
            .first();
        if (existing) await ctx.db.delete(existing._id);
    },
});
