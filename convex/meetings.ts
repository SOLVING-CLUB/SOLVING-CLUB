import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

// ── Queries ────────────────────────────────────

export const getProjectMeetings = query({
    args: { project_id: v.string() },
    handler: async (ctx, args) => {
        const meetings = await ctx.db
            .query("project_meetings")
            .withIndex("by_project", (q) => q.eq("project_id", args.project_id))
            .order("desc")
            .collect();

        const enriched = await Promise.all(
            meetings.map(async (m) => {
                const participants = await ctx.db
                    .query("project_meeting_participants")
                    .withIndex("by_meeting", (q) => q.eq("meeting_id", m._id))
                    .collect();
                return { ...m, participants };
            })
        );
        return enriched;
    },
});

export const getMeetingById = query({
    args: { id: v.id("project_meetings") },
    handler: async (ctx, args) => {
        const meeting = await ctx.db.get(args.id);
        if (!meeting) return null;
        const participants = await ctx.db
            .query("project_meeting_participants")
            .withIndex("by_meeting", (q) => q.eq("meeting_id", args.id))
            .collect();
        return { ...meeting, participants };
    },
});

// ── Mutations ──────────────────────────────────

export const createMeeting = mutation({
    args: {
        project_id: v.string(),
        title: v.string(),
        description: v.optional(v.string()),
        scheduled_at: v.string(),
        duration_minutes: v.number(),
        notes: v.optional(v.string()),
        participant_ids: v.array(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const { participant_ids, ...rest } = args;
        const now = new Date().toISOString();

        const meetingId = await ctx.db.insert("project_meetings", {
            ...rest,
            created_by: identity.subject,
            created_at: now,
            updated_at: now,
        });

        // Add participants
        for (const uid of participant_ids) {
            await ctx.db.insert("project_meeting_participants", {
                meeting_id: meetingId,
                user_id: uid,
                role: uid === identity.subject ? "host" : "participant",
                created_at: now,
            });
        }

        return meetingId;
    },
});

export const updateMeeting = mutation({
    args: {
        id: v.id("project_meetings"),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        scheduled_at: v.optional(v.string()),
        duration_minutes: v.optional(v.number()),
        notes: v.optional(v.string()),
        participant_ids: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Not authenticated");

        const { id, participant_ids, ...patch } = args;
        await ctx.db.patch(id, { ...patch, updated_at: new Date().toISOString() });

        if (participant_ids !== undefined) {
            // Remove existing participants
            const existing = await ctx.db
                .query("project_meeting_participants")
                .withIndex("by_meeting", (q) => q.eq("meeting_id", id))
                .collect();
            for (const p of existing) await ctx.db.delete(p._id);

            // Re-insert
            const now = new Date().toISOString();
            for (const uid of participant_ids) {
                await ctx.db.insert("project_meeting_participants", {
                    meeting_id: id,
                    user_id: uid,
                    role: uid === identity.subject ? "host" : "participant",
                    created_at: now,
                });
            }
        }
    },
});

export const updateMeetingNotes = mutation({
    args: { id: v.id("project_meetings"), notes: v.string() },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.id, { notes: args.notes, updated_at: new Date().toISOString() });
    },
});

export const deleteMeeting = mutation({
    args: { id: v.id("project_meetings") },
    handler: async (ctx, args) => {
        // Delete participants first
        const participants = await ctx.db
            .query("project_meeting_participants")
            .withIndex("by_meeting", (q) => q.eq("meeting_id", args.id))
            .collect();
        for (const p of participants) await ctx.db.delete(p._id);
        await ctx.db.delete(args.id);
    },
});
