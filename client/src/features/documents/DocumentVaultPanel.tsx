import { FormEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { DocumentStatus, StudentDocumentSummary } from '../students/types';
import {
  ALL_DOCUMENT_STATUSES,
  deleteStudentDocument,
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_STATUS_STYLES,
  DOCUMENT_TYPES,
  updateStudentDocument,
  uploadStudentDocument,
} from './documentsApi';

interface DocumentVaultPanelProps {
  leadId: string;
  documents: StudentDocumentSummary[];
  onRefreshStudent: () => Promise<void>;
}

export function DocumentVaultPanel({
  leadId,
  documents,
  onRefreshStudent,
}: DocumentVaultPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [docType, setDocType] = useState<string>(DOCUMENT_TYPES[0]);
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState('');
  const [remarks, setRemarks] = useState('');

  const [isUploading, setIsUploading] = useState(false);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (uploadMode === 'file' && !selectedFile) {
      setErrorMessage('Please select a PDF or image file to upload.');
      return;
    }
    if (uploadMode === 'url' && !fileUrl.trim()) {
      setErrorMessage('Please enter a valid document URL.');
      return;
    }

    setIsUploading(true);
    try {
      await uploadStudentDocument(leadId, {
        docType,
        file: uploadMode === 'file' ? selectedFile : undefined,
        fileUrl: uploadMode === 'url' ? fileUrl.trim() : undefined,
        remarks: remarks.trim() || undefined,
      });
      setSelectedFile(null);
      setFileUrl('');
      setRemarks('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await onRefreshStudent();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to upload document.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleStatusChange = async (
    docId: string,
    status: DocumentStatus
  ) => {
    setBusyDocId(docId);
    setErrorMessage(null);
    try {
      await updateStudentDocument(docId, { status });
      await onRefreshStudent();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to update document status.'
      );
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDelete = async (doc: StudentDocumentSummary) => {
    const confirmed = window.confirm(
      `Remove "${doc.docType}"${doc.fileName ? ` (${doc.fileName})` : ''}?`
    );
    if (!confirmed) {
      return;
    }

    setBusyDocId(doc.id);
    setErrorMessage(null);
    try {
      await deleteStudentDocument(doc.id);
      await onRefreshStudent();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to delete document.'
      );
    } finally {
      setBusyDocId(null);
    }
  };

  const getChecklistStatus = (type: string): DocumentStatus | null => {
    const matches = documents.filter((d) => d.docType === type);
    if (matches.length === 0) return null;
    if (matches.some((d) => d.status === 'VERIFIED')) return 'VERIFIED';
    if (matches.some((d) => d.status === 'UPLOADED')) return 'UPLOADED';
    if (matches.some((d) => d.status === 'PENDING')) return 'PENDING';
    return 'REJECTED';
  };

  return (
    <div className="space-y-5">
      {/* Checklist Overview */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Document Checklist
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DOCUMENT_TYPES.filter((t) => t !== 'Other').map((type) => {
            const status = getChecklistStatus(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => setDocType(type)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                  status === 'VERIFIED'
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : status === 'UPLOADED'
                      ? 'border-sky-200 bg-sky-50/70 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-300'
                      : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300'
                }`}
              >
                <span className="truncate font-medium">{type}</span>
                {status === 'VERIFIED' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : status ? (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                ) : (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300 dark:bg-slate-700" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={(e) => void handleUpload(e)}
        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Add Student Document
          </h3>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setUploadMode('file')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                uploadMode === 'file'
                  ? 'bg-[#0D9488] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Upload className="h-3 w-3" />
              <span>File Upload</span>
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('url')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                uploadMode === 'url'
                  ? 'bg-[#0D9488] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Link2 className="h-3 w-3" />
              <span>Direct URL</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Document Type
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            {uploadMode === 'file' ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  File (PDF, JPG, PNG, WEBP — max 10MB)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] ?? null)
                  }
                  className="block h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-teal-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:file:bg-teal-950/60 dark:file:text-teal-300"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Verified File URL
                </label>
                <input
                  type="url"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional counselor remarks (e.g. Clear scan, valid until 2029)..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isUploading}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-60 sm:w-auto"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{isUploading ? 'Uploading...' : 'Save Document'}</span>
            </button>
          </div>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Documents List */}
      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No documents uploaded yet. Use the form above to add student files.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {documents.map((doc) => {
            const isBusy = busyDocId === doc.id;
            return (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[#0D9488]" />
                      <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {doc.docType}
                      </h4>
                    </div>
                    {doc.fileName && (
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                        {doc.fileName}
                      </p>
                    )}
                    {doc.remarks && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                        {doc.remarks}
                      </p>
                    )}
                    <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                      Added{' '}
                      {new Date(doc.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      DOCUMENT_STATUS_STYLES[doc.status]
                    }`}
                  >
                    {DOCUMENT_STATUS_LABELS[doc.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${doc.docType}`}
                      value={doc.status}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleStatusChange(
                          doc.id,
                          e.target.value as DocumentStatus
                        )
                      }
                      className="h-7 rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {ALL_DOCUMENT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {DOCUMENT_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>

                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0D9488] transition-colors hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-950/40"
                      >
                        <span>View / Download</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(doc)}
                    title="Delete document"
                    aria-label={`Delete ${doc.docType}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
