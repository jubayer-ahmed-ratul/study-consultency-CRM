import { UserRole } from '../../types/auth';

export type LeadSource =
  | 'WEBSITE_CONTACT'
  | 'WEBSITE_EVENT'
  | 'FACEBOOK'
  | 'WHATSAPP'
  | 'WALK_IN'
  | 'OTHER';

export type LeadStage =
  | 'NEW_LEAD'
  | 'COUNSELED'
  | 'DOCS_COLLECTED'
  | 'APPLIED'
  | 'OFFER_RECEIVED'
  | 'VISA_FILED'
  | 'ENROLLED'
  | 'LOST';

export interface CounselorOption {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LeadRecord {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  whatsapp: string | null;
  city: string | null;
  preferredCountry: string;
  preferredIntake: string | null;
  studyLevel: string | null;
  academicSummary: string | null;
  englishTest: string | null;
  englishScore: string | null;
  estimatedBudget: string | null;
  source: LeadSource;
  stage: LeadStage;
  assignedToId: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo: {
    id: string;
    name: string;
    email: string;
  } | null;
  _count: {
    documents: number;
    applications: number;
  };
}

export interface LeadsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface LeadsResponse {
  leads: LeadRecord[];
  pagination: LeadsPagination;
  countries: string[];
}

export interface LeadsQueryParams {
  search?: string;
  stage?: LeadStage | '';
  source?: LeadSource | '';
  preferredCountry?: string;
  assignedToId?: string;
  unassigned?: boolean;
  page?: number;
  limit?: number;
}

export interface PipelineQueryParams {
  search?: string;
  source?: LeadSource | '';
  preferredCountry?: string;
  assignedToId?: string;
  unassigned?: boolean;
}

export interface PipelineResponse {
  stages: Record<LeadStage, LeadRecord[]>;
  counts: Record<LeadStage, number>;
  totalCount: number;
  activeCount: number;
  countries: string[];
}

export interface CreateLeadPayload {
  fullName: string;
  phone: string;
  email?: string;
  whatsapp?: string;
  city?: string;
  preferredCountry?: string;
  preferredIntake?: string;
  studyLevel?: string;
  academicSummary?: string;
  englishTest?: string;
  englishScore?: string;
  estimatedBudget?: string;
  source: LeadSource;
  assignedToId?: string | null;
  nextFollowUpAt?: string;
  note?: string;
}

export interface WebhookInfoResponse {
  webhookSecret: string;
  endpointPath: string;
}

export interface SimulateWebhookResponse {
  success: boolean;
  leadId: string;
  deduplicated: boolean;
}

export const ALL_SOURCES: LeadSource[] = [
  'WEBSITE_CONTACT',
  'WEBSITE_EVENT',
  'FACEBOOK',
  'WHATSAPP',
  'WALK_IN',
  'OTHER',
];

export const ALL_STAGES: LeadStage[] = [
  'NEW_LEAD',
  'COUNSELED',
  'DOCS_COLLECTED',
  'APPLIED',
  'OFFER_RECEIVED',
  'VISA_FILED',
  'ENROLLED',
  'LOST',
];

export const SOURCE_LABELS: Record<LeadSource, string> = {
  WEBSITE_CONTACT: 'Website Contact',
  WEBSITE_EVENT: 'Website Event',
  FACEBOOK: 'Facebook',
  WHATSAPP: 'WhatsApp',
  WALK_IN: 'Walk-In',
  OTHER: 'Other',
};

export const SOURCE_BADGE_STYLES: Record<LeadSource, string> = {
  WEBSITE_CONTACT:
    'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800/60',
  WEBSITE_EVENT:
    'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-800/60',
  FACEBOOK:
    'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800/60',
  WHATSAPP:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60',
  WALK_IN:
    'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60',
  OTHER:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

export const STAGE_LABELS: Record<LeadStage, string> = {
  NEW_LEAD: 'New Lead',
  COUNSELED: 'Counseled',
  DOCS_COLLECTED: 'Docs Collected',
  APPLIED: 'Applied',
  OFFER_RECEIVED: 'Offer Received',
  VISA_FILED: 'Visa Filed',
  ENROLLED: 'Enrolled',
  LOST: 'Lost',
};

export const STAGE_BADGE_STYLES: Record<LeadStage, string> = {
  NEW_LEAD:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  COUNSELED:
    'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
  DOCS_COLLECTED:
    'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60',
  APPLIED:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
  OFFER_RECEIVED:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  VISA_FILED:
    'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800/60',
  ENROLLED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  LOST:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
};
