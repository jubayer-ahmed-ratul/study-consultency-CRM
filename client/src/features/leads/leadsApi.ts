import { API_BASE_URL, ApiError, apiRequest } from '../../lib/api';
import {
  CounselorOption,
  CreateLeadPayload,
  LeadRecord,
  LeadStage,
  LeadsQueryParams,
  LeadsResponse,
  PipelineQueryParams,
  PipelineResponse,
  SimulateWebhookResponse,
  WebhookInfoResponse,
} from './types';

export async function fetchLeads(
  params: LeadsQueryParams
): Promise<LeadsResponse> {
  const query = new URLSearchParams();

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.stage) {
    query.set('stage', params.stage);
  }
  if (params.source) {
    query.set('source', params.source);
  }
  if (params.preferredCountry) {
    query.set('preferredCountry', params.preferredCountry);
  }
  if (params.unassigned) {
    query.set('unassigned', 'true');
  } else if (params.assignedToId) {
    query.set('assignedToId', params.assignedToId);
  }
  if (params.page) {
    query.set('page', String(params.page));
  }
  if (params.limit) {
    query.set('limit', String(params.limit));
  }

  const queryString = query.toString();
  return apiRequest<LeadsResponse>(
    `/leads${queryString ? `?${queryString}` : ''}`
  );
}

export async function fetchPipelineLeads(
  params: PipelineQueryParams
): Promise<PipelineResponse> {
  const query = new URLSearchParams();

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.source) {
    query.set('source', params.source);
  }
  if (params.preferredCountry) {
    query.set('preferredCountry', params.preferredCountry);
  }
  if (params.unassigned) {
    query.set('unassigned', 'true');
  } else if (params.assignedToId) {
    query.set('assignedToId', params.assignedToId);
  }

  const queryString = query.toString();
  return apiRequest<PipelineResponse>(
    `/leads/pipeline${queryString ? `?${queryString}` : ''}`
  );
}

export async function createLead(
  payload: CreateLeadPayload
): Promise<{ lead: LeadRecord }> {
  return apiRequest<{ lead: LeadRecord }>('/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function assignLead(
  leadId: string,
  assignedToId: string | null
): Promise<{ lead: LeadRecord }> {
  return apiRequest<{ lead: LeadRecord }>(`/leads/${leadId}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ assignedToId }),
  });
}

export async function updateLeadStage(
  leadId: string,
  stage: LeadStage
): Promise<{ lead: LeadRecord }> {
  return apiRequest<{ lead: LeadRecord }>(`/leads/${leadId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  });
}

export async function fetchCounselors(): Promise<{
  counselors: CounselorOption[];
}> {
  return apiRequest<{ counselors: CounselorOption[] }>('/team/counselors');
}

export async function fetchWebhookInfo(): Promise<WebhookInfoResponse> {
  return apiRequest<WebhookInfoResponse>('/workspace/webhook-info');
}

export async function simulateWebsiteInquiry(
  webhookSecret: string
): Promise<SimulateWebhookResponse> {
  const uniqueSuffix = Math.floor(1000 + Math.random() * 9000);
  const response = await fetch(`${API_BASE_URL}/webhooks/studysphere-lead`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-webhook-secret': webhookSecret,
    },
    body: JSON.stringify({
      fullName: `Zarin Tasnim ${uniqueSuffix}`,
      email: `zarin.tasnim.${uniqueSuffix}@example.com`,
      phone: `+880171100${uniqueSuffix}`,
      whatsapp: `+880171100${uniqueSuffix}`,
      city: 'Dhaka',
      preferredCountry: 'United Kingdom',
      preferredIntake: 'September 2026',
      studyLevel: 'Masters',
      englishTest: 'IELTS',
      englishScore: '7.0',
      source: 'WEBSITE_CONTACT',
      message: 'Interested in UK MSc Data Science scholarship options.',
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    success?: boolean;
    leadId?: string;
    deduplicated?: boolean;
  };

  if (!response.ok) {
    throw new ApiError(
      data.error || 'Failed to simulate website inquiry.',
      response.status
    );
  }

  return data as SimulateWebhookResponse;
}
