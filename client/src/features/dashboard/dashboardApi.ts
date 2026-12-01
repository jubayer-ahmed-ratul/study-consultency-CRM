import { apiRequest } from '../../lib/api';
import { UserRole } from '../../types/auth';
import { LeadStage } from '../leads/types';

export interface FollowUpItem {
  id: string;
  fullName: string;
  phone: string;
  whatsapp: string | null;
  preferredCountry: string;
  stage: LeadStage;
  nextFollowUpAt: string;
  assignedTo: {
    id: string;
    name: string;
  } | null;
}

export interface CountryBreakdownItem {
  country: string;
  count: number;
}

export interface CounselorWorkloadItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedLeadsCount: number;
  activeApplicationsCount: number;
  enrolledCount: number;
}

export interface DashboardResponse {
  kpis: {
    totalLeads: number;
    activePipelineCount: number;
    enrolledCount: number;
    offersCount: number;
    verifiedDocsCount: number;
    unassignedLeadsCount?: number;
  };
  followUps: {
    overdue: FollowUpItem[];
    today: FollowUpItem[];
    upcoming: FollowUpItem[];
  };
  stageBreakdown: Record<LeadStage, number>;
  countryBreakdown: CountryBreakdownItem[];
  counselorWorkload: CounselorWorkloadItem[];
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>('/dashboard');
}
