import { apiRequest } from '../../lib/api';
import {
  ActivityRecord,
  CreateActivityPayload,
  Student360Record,
  UpdateStudentPayload,
} from './types';

export async function fetchStudentProfile(
  leadId: string
): Promise<{ lead: Student360Record }> {
  return apiRequest<{ lead: Student360Record }>(`/leads/${leadId}`);
}

export async function updateStudentProfile(
  leadId: string,
  payload: UpdateStudentPayload
): Promise<{ lead: Student360Record }> {
  return apiRequest<{ lead: Student360Record }>(`/leads/${leadId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function createStudentActivity(
  leadId: string,
  payload: CreateActivityPayload
): Promise<{ activity: ActivityRecord; lead: Student360Record }> {
  return apiRequest<{ activity: ActivityRecord; lead: Student360Record }>(
    `/leads/${leadId}/activities`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
