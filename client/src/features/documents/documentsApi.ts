import { apiRequest } from '../../lib/api';
import { DocumentStatus, StudentDocumentSummary } from '../students/types';

export const DOCUMENT_TYPES = [
  'Passport',
  'Academic Transcripts',
  'English Proficiency (IELTS/PTE/Duolingo)',
  'CV / Resume',
  'SOP / Study Plan',
  'Bank Statement / Sponsor Docs',
  'Offer Letter',
  'Other',
] as const;

export const ALL_DOCUMENT_STATUSES: DocumentStatus[] = [
  'PENDING',
  'UPLOADED',
  'VERIFIED',
  'REJECTED',
];

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  PENDING: 'Pending',
  UPLOADED: 'Uploaded',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
};

export const DOCUMENT_STATUS_STYLES: Record<DocumentStatus, string> = {
  PENDING:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  UPLOADED:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  VERIFIED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  REJECTED:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
};

export interface UploadDocumentPayload {
  docType: string;
  file?: File | null;
  fileUrl?: string;
  remarks?: string;
}

export async function uploadStudentDocument(
  leadId: string,
  payload: UploadDocumentPayload
): Promise<{ document: StudentDocumentSummary }> {
  if (payload.file) {
    const formData = new FormData();
    formData.append('docType', payload.docType);
    formData.append('file', payload.file);
    if (payload.remarks?.trim()) {
      formData.append('remarks', payload.remarks.trim());
    }

    return apiRequest<{ document: StudentDocumentSummary }>(
      `/leads/${leadId}/documents`,
      {
        method: 'POST',
        body: formData,
      }
    );
  }

  return apiRequest<{ document: StudentDocumentSummary }>(
    `/leads/${leadId}/documents`,
    {
      method: 'POST',
      body: JSON.stringify({
        docType: payload.docType,
        fileUrl: payload.fileUrl?.trim() || undefined,
        remarks: payload.remarks?.trim() || undefined,
      }),
    }
  );
}

export async function updateStudentDocument(
  docId: string,
  payload: {
    status?: DocumentStatus;
    remarks?: string | null;
    docType?: string;
  }
): Promise<{ document: StudentDocumentSummary }> {
  return apiRequest<{ document: StudentDocumentSummary }>(
    `/documents/${docId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteStudentDocument(
  docId: string
): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>(`/documents/${docId}`, {
    method: 'DELETE',
  });
}
