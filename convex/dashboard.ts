import { query } from "./_generated/server";

export const getStats = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) return { activeProjects: 0, totalHours: 0, completedTasks: 0, teamMembers: 1 };

        const userId = identity.subject;

        // Active projects owned by user
        const allProjects = await ctx.db
            .query("projects")
            .withIndex("by_owner", (q) => q.eq("owner_id", userId))
            .collect();
        const activeProjects = allProjects.filter(
            (p) => p.status === "active" || p.status === "planning"
        ).length;

        // Completed tasks assigned to user
        const allTasks = await ctx.db
            .query("project_tasks")
            .collect();
        const completedTasks = allTasks.filter(
            (t) => t.assigned_to === userId && t.status === "completed"
        ).length;

        // Total hours from calendar availability
        const avail = await ctx.db
            .query("calendar_availability")
            .withIndex("by_user", (q) => q.eq("user_id", userId))
            .collect();
        let totalHours = 0;
        for (const a of avail) {
            const start = new Date(`2000-01-01T${a.start_time}`);
            const end = new Date(`2000-01-01T${a.end_time}`);
            totalHours += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        }

        // All profiles for team member count
        const allProfiles = await ctx.db.query("profiles").collect();

        return {
            activeProjects,
            completedTasks,
            totalHours: Math.round(totalHours * 10) / 10,
            teamMembers: allProfiles.length,
        };
    },
});

// Alias used by DashboardPage
export const getDashboardStats = getStats;
