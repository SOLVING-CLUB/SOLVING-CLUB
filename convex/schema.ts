import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

// ──────────────────────────────────────────────
// Project tasks (original)
// ──────────────────────────────────────────────
const projectTasks = defineTable({
  project_id: v.string(),
  task_number: v.optional(v.number()),
  title: v.string(),
  description: v.optional(v.string()),
  status: v.string(),
  priority: v.string(),
  priority_label: v.optional(v.string()),
  due_date: v.optional(v.string()),
  start_date: v.optional(v.string()),
  assigned_to: v.optional(v.string()),
  assigned_team: v.optional(v.string()),
  created_by: v.optional(v.string()),
  created_at: v.string(),
  updated_at: v.string(),
  completed_at: v.optional(v.string()),
  tags: v.optional(v.array(v.string())),
  labels: v.optional(v.array(v.string())),
  sprint: v.optional(v.string()),
  milestone: v.optional(v.string()),
  estimated_hours: v.optional(v.number()),
  actual_hours: v.optional(v.number()),
  order_index: v.optional(v.number()),
  supporting_links: v.optional(v.array(v.string())),
}).index("by_project", ["project_id"]);

const taskComments = defineTable({
  task_id: v.id("project_tasks"),
  user_id: v.string(),
  comment: v.string(),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_task", ["task_id"]);

const taskCustomProperties = defineTable({
  project_id: v.string(),
  property_name: v.string(),
  property_type: v.string(),
  property_options: v.optional(v.array(v.string())),
  display_order: v.number(),
  is_required: v.boolean(),
  created_at: v.string(),
}).index("by_project", ["project_id"]);

const taskCustomValues = defineTable({
  task_id: v.id("project_tasks"),
  property_id: v.id("project_task_custom_properties"),
  value_text: v.optional(v.string()),
  value_number: v.optional(v.number()),
  value_date: v.optional(v.string()),
  value_boolean: v.optional(v.boolean()),
  value_array: v.optional(v.array(v.any())),
})
  .index("by_task", ["task_id"])
  .index("by_task_property", ["task_id", "property_id"]);

// ──────────────────────────────────────────────
// Profiles
// ──────────────────────────────────────────────
const profiles = defineTable({
  user_id: v.string(),
  full_name: v.optional(v.string()),
  avatar_url: v.optional(v.string()),
  email: v.optional(v.string()),
  role: v.optional(v.string()),
  is_admin: v.optional(v.boolean()),
  bio: v.optional(v.string()),
  phone: v.optional(v.string()),
  timezone: v.optional(v.string()),
  // Profile-page specific fields
  career_focus: v.optional(v.string()),
  skills: v.optional(v.array(v.string())),
  experience: v.optional(v.string()),
  current_status: v.optional(v.string()),
  portfolio: v.optional(v.string()),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_user", ["user_id"]);

// ──────────────────────────────────────────────
// Clients
// ──────────────────────────────────────────────
const clients = defineTable({
  owner_id: v.string(),
  name: v.string(),
  email: v.optional(v.string()),
  company: v.optional(v.string()),
  phone: v.optional(v.string()),
  notes: v.optional(v.string()),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_owner", ["owner_id"]);

// ──────────────────────────────────────────────
// Projects
// ──────────────────────────────────────────────
const projects = defineTable({
  name: v.string(),
  description: v.optional(v.string()),
  status: v.string(), // planning | active | completed | on-hold
  owner_id: v.string(),
  client_id: v.optional(v.string()),
  client_name: v.optional(v.string()),
  client_email: v.optional(v.string()),
  client_company: v.optional(v.string()),
  client_phone: v.optional(v.string()),
  client_notes: v.optional(v.string()),
  created_at: v.string(),
  updated_at: v.string(),
})
  .index("by_owner", ["owner_id"])
  .index("by_status", ["status"]);

const projectMembers = defineTable({
  project_id: v.id("projects"),
  user_id: v.string(),
  // owner | admin | member | viewer
  role: v.string(),
  created_at: v.string(),
})
  .index("by_project", ["project_id"])
  .index("by_user", ["user_id"])
  .index("by_project_user", ["project_id", "user_id"]);

// ──────────────────────────────────────────────
// Notifications
// ──────────────────────────────────────────────
const notifications = defineTable({
  user_id: v.string(),
  type: v.string(), // meeting_scheduled | meeting_updated | task_assigned | message | other
  title: v.string(),
  message: v.string(),
  related_id: v.optional(v.string()),
  related_type: v.optional(v.string()),
  is_read: v.boolean(),
  created_at: v.string(),
})
  .index("by_user", ["user_id"])
  .index("by_user_read", ["user_id", "is_read"]);

// ──────────────────────────────────────────────
// Meetings
// ──────────────────────────────────────────────
const projectMeetings = defineTable({
  project_id: v.string(),
  title: v.string(),
  description: v.optional(v.string()),
  scheduled_at: v.string(), // ISO string
  duration_minutes: v.number(),
  notes: v.optional(v.string()),
  created_by: v.string(),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_project", ["project_id"]);

const projectMeetingParticipants = defineTable({
  meeting_id: v.id("project_meetings"),
  user_id: v.string(),
  role: v.string(), // host | participant
  created_at: v.string(),
})
  .index("by_meeting", ["meeting_id"])
  .index("by_user", ["user_id"]);

// ──────────────────────────────────────────────
// Global Tasks
// ──────────────────────────────────────────────
const globalTaskCategories = defineTable({
  name: v.string(),
  color: v.optional(v.string()),
  description: v.optional(v.string()),
  created_by: v.string(),
  created_at: v.string(),
}).index("by_creator", ["created_by"]);

const globalTaskTags = defineTable({
  name: v.string(),
  color: v.optional(v.string()),
  created_by: v.string(),
  created_at: v.string(),
}).index("by_creator", ["created_by"]);

const globalTasks = defineTable({
  title: v.string(),
  description: v.optional(v.string()),
  status: v.string(), // todo | in-progress | completed | cancelled
  priority: v.string(), // low | medium | high | urgent
  category_id: v.optional(v.string()),
  assigned_to: v.optional(v.string()),
  created_by: v.string(),
  project_id: v.optional(v.string()),
  project_task_id: v.optional(v.string()),
  parent_task_id: v.optional(v.string()),
  due_date: v.optional(v.string()),
  start_date: v.optional(v.string()),
  completed_at: v.optional(v.string()),
  is_recurring: v.optional(v.boolean()),
  recurrence_pattern: v.optional(v.string()),
  estimated_hours: v.optional(v.number()),
  actual_hours: v.optional(v.number()),
  created_at: v.string(),
  updated_at: v.string(),
})
  .index("by_creator", ["created_by"])
  .index("by_status", ["status"])
  .index("by_assignee", ["assigned_to"]);

const globalTaskTagAssignments = defineTable({
  task_id: v.id("global_tasks"),
  tag_id: v.id("global_task_tags"),
}).index("by_task", ["task_id"]);

const globalTaskComments = defineTable({
  task_id: v.id("global_tasks"),
  user_id: v.string(),
  content: v.string(),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_task", ["task_id"]);

const globalTaskTimeEntries = defineTable({
  task_id: v.id("global_tasks"),
  user_id: v.string(),
  start_time: v.string(),
  end_time: v.optional(v.string()),
  hours: v.optional(v.number()),
  description: v.optional(v.string()),
  created_at: v.string(),
}).index("by_task", ["task_id"]);

// ──────────────────────────────────────────────
// Calendar Availability / Hours
// ──────────────────────────────────────────────
const calendarAvailability = defineTable({
  user_id: v.string(),
  day_of_week: v.optional(v.number()),
  date: v.optional(v.string()),
  start_time: v.string(),
  end_time: v.string(),
  title: v.optional(v.string()),
  availability_type: v.optional(v.string()), // available | busy | tentative
  is_available: v.optional(v.boolean()),
  notes: v.optional(v.string()),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_user", ["user_id"]);

// ──────────────────────────────────────────────
// Learnings
// ──────────────────────────────────────────────
const learnings = defineTable({
  user_id: v.string(),
  title: v.string(),
  description: v.optional(v.string()),
  content: v.optional(v.string()),
  url: v.optional(v.string()),
  tags: v.optional(v.array(v.string())),
  category: v.optional(v.string()),
  difficulty: v.optional(v.string()), // beginner | intermediate | advanced
  estimated_time: v.optional(v.number()), // minutes
  rating: v.optional(v.number()),
  completed: v.optional(v.boolean()),
  is_public: v.optional(v.boolean()),
  created_at: v.string(),
  updated_at: v.string(),
}).index("by_user", ["user_id"]);

// ──────────────────────────────────────────────
// Financial
// ──────────────────────────────────────────────
const financialRecords = defineTable({
  project_id: v.optional(v.string()),
  user_id: v.string(),
  type: v.string(), // income | expense
  amount: v.number(),
  currency: v.optional(v.string()),
  description: v.optional(v.string()),
  category: v.optional(v.string()),
  date: v.string(),
  is_paid: v.optional(v.boolean()),
  created_at: v.string(),
  updated_at: v.string(),
})
  .index("by_user", ["user_id"])
  .index("by_project", ["project_id"]);

// ──────────────────────────────────────────────
// Profile Sections (custom profile cards)
// ──────────────────────────────────────────────
const profileSections = defineTable({
  user_id: v.string(),
  key: v.string(), // unique within user: personal | skills | professional | projects | custom
  title: v.string(),
  type: v.string(),
  position: v.number(),
  content: v.any(),
  created_at: v.string(),
  updated_at: v.string(),
})
  .index("by_user", ["user_id"])
  .index("by_user_key", ["user_id", "key"]);

// ──────────────────────────────────────────────
// Project Messages (chat)
// ──────────────────────────────────────────────
const projectMessages = defineTable({
  project_id: v.string(),
  user_id: v.string(),
  content: v.string(),
  created_at: v.string(),
}).index("by_project", ["project_id"]);


export default defineSchema({
  // Project tasks
  project_tasks: projectTasks,
  project_task_comments: taskComments,
  project_task_custom_properties: taskCustomProperties,
  project_task_custom_values: taskCustomValues,

  // Profiles & users
  profiles,
  profile_sections: profileSections,

  // Clients
  clients,

  // Projects
  projects,
  project_members: projectMembers,

  // Notifications
  notifications,

  // Meetings
  project_meetings: projectMeetings,
  project_meeting_participants: projectMeetingParticipants,

  // Global tasks
  global_task_categories: globalTaskCategories,
  global_task_tags: globalTaskTags,
  global_tasks: globalTasks,
  global_task_tag_assignments: globalTaskTagAssignments,
  global_task_comments: globalTaskComments,
  global_task_time_entries: globalTaskTimeEntries,

  // Calendar/hours
  calendar_availability: calendarAvailability,

  // Learnings
  learnings,

  // Financial
  financial_records: financialRecords,

  // Project messages
  project_messages: projectMessages,

  // Convex Auth — required internal tables
  ...authTables,
});

