// Meetings API — backed by Convex
import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';
import type {
  ProjectMeetingWithParticipants,
  CreateMeetingInput,
  MeetingUpdateInput,
} from '@/lib/types/meetings';
import { createNotificationsForUsers } from './notifications';

const convexUrl = import.meta.env.VITE_CONVEX_URL!;
const convex = new ConvexReactClient(convexUrl);

const meetingsApi = {
  getProjectMeetings: anyApi.meetings.getProjectMeetings,
  createMeeting: anyApi.meetings.createMeeting,
  updateMeeting: anyApi.meetings.updateMeeting,
  updateMeetingNotes: anyApi.meetings.updateMeetingNotes,
  deleteMeeting: anyApi.meetings.deleteMeeting,
};

export async function getProjectMeetings(projectId: string): Promise<ProjectMeetingWithParticipants[]> {
  const data = await convex.query(meetingsApi.getProjectMeetings, { project_id: projectId });
  return ((data ?? []) as any[]).map((m: any) => ({
    ...m,
    id: m._id,
    participants: (m.participants ?? []).map((p: any) => ({ ...p, id: p._id })),
  })) as ProjectMeetingWithParticipants[];
}

export async function createProjectMeeting(input: CreateMeetingInput): Promise<ProjectMeetingWithParticipants> {
  const { participant_ids, scheduled_at, ...rest } = input;

  const meetingId = await convex.mutation(meetingsApi.createMeeting, {
    ...rest,
    scheduled_at: scheduled_at instanceof Date ? scheduled_at.toISOString() : scheduled_at,
    participant_ids,
  } as any) as string;

  // Send notifications
  if (participant_ids.length > 0) {
    try {
      const scheduledDate = scheduled_at instanceof Date ? scheduled_at : new Date(scheduled_at as string);
      const formattedDate = scheduledDate.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      });
      const formattedTime = scheduledDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

      await createNotificationsForUsers(participant_ids, {
        type: 'meeting_scheduled',
        title: 'New Meeting Scheduled',
        message: `You have been invited to "${input.title}" on ${formattedDate} at ${formattedTime}.`,
        related_id: meetingId,
        related_type: 'meeting',
      });
    } catch (err) {
      console.error('Error sending meeting notifications:', err);
    }
  }

  const meetings = await getProjectMeetings(input.project_id);
  return meetings.find((m: any) => m._id === meetingId || m.id === meetingId) ?? meetings[0];
}

export async function updateProjectMeeting(meetingId: string, updates: MeetingUpdateInput): Promise<void> {
  const { scheduled_at, participant_ids, ...rest } = updates;
  await convex.mutation(meetingsApi.updateMeeting, {
    id: meetingId as any,
    ...rest,
    scheduled_at: scheduled_at instanceof Date ? scheduled_at.toISOString() : scheduled_at,
    participant_ids,
  } as any);
}

export async function updateProjectMeetingNotes(meetingId: string, notes: string): Promise<void> {
  await convex.mutation(meetingsApi.updateMeetingNotes, { id: meetingId as any, notes });
}

export async function deleteProjectMeeting(meetingId: string): Promise<void> {
  await convex.mutation(meetingsApi.deleteMeeting, { id: meetingId as any });
}

export async function getMeetingConflicts(
  _projectId: string,
  _participantIds: string[],
  _scheduledAt: Date,
  _durationMinutes: number,
): Promise<any[]> {
  return [];
}
