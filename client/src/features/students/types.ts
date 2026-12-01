import { UserRole } from '../../types/auth';
import { LeadRecord, LeadStage } from '../leads/types';

export type ActivityType =
  | 'NOTE'
  | 'CALL'
  | 'MEETING'
  | 'STAGE_CHANGE'
  | 'WEBHOOK_RECEIVED'
  | 'ASSIGNMENT';

export type DocumentStatus = 'PENDING' | 'UPLOADED' | 'VERIFIED' | 'REJECTED';

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'CONDITIONAL_OFFER'
  | 'UNCONDITIONAL_OFFER'
  | 'VISA_APPROVED'
  | 'REJECTED';

export interface ActivityRecord {
  id: string;
  leadId: string;
  authorId: string | null;
  type: ActivityType;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface StudentDocumentSummary {
  id: string;
  docType: string;
  fileName: string | null;
  fileUrl: string | null;
  status: DocumentStatus;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationSummary {
  id: string;
  universityName: string;
  country: string;
  programName: string;
  intake: string;
  status: ApplicationStatus;
  tuitionFee: string | null;
  appliedDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Student360Record extends Omit<LeadRecord, 'assignedTo'> {
  assignedTo: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
  activities: ActivityRecord[];
  documents: StudentDocumentSummary[];
  applications: ApplicationSummary[];
}

export interface UpdateStudentPayload {
  fullName?: string;
  email?: string | null;
  phone?: string;
  whatsapp?: string | null;
  city?: string | null;
  preferredCountry?: string;
  preferredIntake?: string | null;
  studyLevel?: string | null;
  academicSummary?: string | null;
  englishTest?: string | null;
  englishScore?: string | null;
  estimatedBudget?: string | null;
  stage?: LeadStage;
  assignedToId?: string | null;
  nextFollowUpAt?: string | null;
}

export interface CreateActivityPayload {
  type: 'NOTE' | 'CALL' | 'MEETING';
  content: string;
  nextFollowUpAt?: string | null;
}
