import { apiRequest } from '../../lib/api';
import { UserRole } from '../../types/auth';

export interface TeamMemberRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl: string | null;
  createdAt: string;
  _count: {
    assignedLeads: number;
  };
}

export interface CreateTeamMemberPayload {
  name: string;
  email: string;
  password: string;
  role: 'MANAGER' | 'COUNSELOR';
}

export async function fetchTeamMembers(): Promise<{
  members: TeamMemberRecord[];
}> {
  return apiRequest<{ members: TeamMemberRecord[] }>('/team/members');
}

export async function createTeamMember(
  payload: CreateTeamMemberPayload
): Promise<{ member: TeamMemberRecord }> {
  return apiRequest<{ member: TeamMemberRecord }>('/team/members', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTeamMember(
  userId: string,
  payload: { role?: 'MANAGER' | 'COUNSELOR'; isActive?: boolean }
): Promise<{ member: TeamMemberRecord }> {
  return apiRequest<{ member: TeamMemberRecord }>(`/team/members/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function rotateWebhookSecret(): Promise<{
  webhookSecret: string;
  endpointPath: string;
}> {
  return apiRequest<{ webhookSecret: string; endpointPath: string }>(
    '/workspace/webhook-secret',
    {
      method: 'PATCH',
    }
  );
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
