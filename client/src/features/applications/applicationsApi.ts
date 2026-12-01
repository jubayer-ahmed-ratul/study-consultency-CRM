import { apiRequest } from '../../lib/api';
import { ApplicationStatus, ApplicationSummary } from '../students/types';

export const ALL_APPLICATION_STATUSES: ApplicationStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'CONDITIONAL_OFFER',
  'UNCONDITIONAL_OFFER',
  'VISA_APPROVED',
  'REJECTED',
];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  CONDITIONAL_OFFER: 'Conditional Offer',
  UNCONDITIONAL_OFFER: 'Unconditional Offer',
  VISA_APPROVED: 'Visa Approved',
  REJECTED: 'Rejected',
};

export const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  DRAFT:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  SUBMITTED:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  CONDITIONAL_OFFER:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  UNCONDITIONAL_OFFER:
    'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60',
  VISA_APPROVED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  REJECTED:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
};

export interface GlobalApplicationRecord extends ApplicationSummary {
  lead: {
    id: string;
    fullName: string;
    phone: string;
    preferredCountry: string;
    assignedTo: {
      id: string;
      name: string;
    } | null;
  };
}

export interface SaveApplicationPayload {
  universityName: string;
  country: string;
  programName: string;
  intake: string;
  status: ApplicationStatus;
  tuitionFee?: string | null;
  appliedDate?: string | null;
  notes?: string | null;
}

export async function fetchGlobalApplications(params: {
  search?: string;
  status?: ApplicationStatus | '';
  country?: string;
}): Promise<{ applications: GlobalApplicationRecord[]; countries: string[] }> {
  const query = new URLSearchParams();
  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.status) {
    query.set('status', params.status);
  }
  if (params.country) {
    query.set('country', params.country);
  }
  const qs = query.toString();
  return apiRequest<{
    applications: GlobalApplicationRecord[];
    countries: string[];
  }>(`/applications${qs ? `?${qs}` : ''}`);
}

export async function createStudentApplication(
  leadId: string,
  payload: SaveApplicationPayload
): Promise<{ application: ApplicationSummary }> {
  return apiRequest<{ application: ApplicationSummary }>(
    `/leads/${leadId}/applications`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function updateStudentApplication(
  appId: string,
  payload: Partial<SaveApplicationPayload>
): Promise<{ application: ApplicationSummary }> {
  return apiRequest<{ application: ApplicationSummary }>(
    `/applications/${appId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteStudentApplication(
  appId: string
): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>(`/applications/${appId}`, {
    method: 'DELETE',
  });
}
