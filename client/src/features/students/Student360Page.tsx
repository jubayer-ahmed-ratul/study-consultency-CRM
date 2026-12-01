import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  FileText,
  GraduationCap,
  Loader2,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { StudentApplicationsPanel } from '../applications/StudentApplicationsPanel';
import { DocumentVaultPanel } from '../documents/DocumentVaultPanel';
import { fetchCounselors } from '../leads/leadsApi';
import {
  ALL_STAGES,
  CounselorOption,
  LeadStage,
  SOURCE_BADGE_STYLES,
  SOURCE_LABELS,
  STAGE_BADGE_STYLES,
  STAGE_LABELS,
} from '../leads/types';
import { getFollowUpInfo } from '../pipeline/pipelineConfig';
import { StudentProfileCard } from './StudentProfileCard';
import { StudentTimeline } from './StudentTimeline';
import {
  createStudentActivity,
  fetchStudentProfile,
  updateStudentProfile,
} from './studentsApi';
import {
  CreateActivityPayload,
  Student360Record,
  UpdateStudentPayload,
} from './types';

function toDateTimeLocalValue(isoString: string | null): string {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toWhatsAppDigits(raw: string): string {
  return raw.replace(/\D+/g, '');
}

export function Student360Page() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [student, setStudent] = useState<Student360Record | null>(null);
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSubmittingActivity, setIsSubmittingActivity] = useState(false);
  const [activeModuleTab, setActiveModuleTab] = useState<
    'documents' | 'applications'
  >('documents');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStudent = useCallback(async () => {
    if (!id) {
      setErrorMessage('Student profile not found.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [profileRes, counselorsRes] = await Promise.all([
        fetchStudentProfile(id),
        fetchCounselors().catch(() => ({ counselors: [] as CounselorOption[] })),
      ]);
      setStudent(profileRes.lead);
      setCounselors(counselorsRes.counselors);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load student profile.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadStudent();
  }, [loadStudent]);

  const handleSaveProfile = async (
    payload: UpdateStudentPayload
  ): Promise<boolean> => {
    if (!student) {
      return false;
    }
    setIsSavingProfile(true);
    setErrorMessage(null);
    try {
      const { lead } = await updateStudentProfile(student.id, payload);
      setStudent(lead);
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to update student profile.'
      );
      return false;
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCreateActivity = async (
    payload: CreateActivityPayload
  ): Promise<boolean> => {
    if (!student) {
      return false;
    }
    setIsSubmittingActivity(true);
    setErrorMessage(null);
    try {
      const { lead } = await createStudentActivity(student.id, payload);
      setStudent(lead);
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Unable to log activity.'
      );
      return false;
    } finally {
      setIsSubmittingActivity(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
          <span>Loading Student 360° workspace...</span>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMessage || 'Student profile could not be loaded.'}</span>
        </div>
      </div>
    );
  }

  const whatsappNumber = student.whatsapp || student.phone;
  const whatsappDigits = whatsappNumber ? toWhatsAppDigits(whatsappNumber) : '';
  const followUpInfo = getFollowUpInfo(student.nextFollowUpAt);

  return (
    <div className="space-y-5">
      {/* Top Header Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {student.fullName}
              </h1>

              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  SOURCE_BADGE_STYLES[student.source]
                }`}
              >
                {SOURCE_LABELS[student.source]}
              </span>
            </div>

            {/* Quick Contact Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {student.phone && (
                <a
                  href={`tel:${student.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950/50 dark:hover:text-teal-300"
                >
                  <Phone className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>{student.phone}</span>
                </a>
              )}

              {whatsappDigits && (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}

              {followUpInfo && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${followUpInfo.badgeClass}`}
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>{followUpInfo.label}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setActiveModuleTab('documents')}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
              >
                <FileText className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>{student.documents.length} Docs</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModuleTab('applications')}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
              >
                <GraduationCap className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>{student.applications.length} Applications</span>
              </button>
            </div>
          </div>

          {/* Right Controls: Stage Selector & Quick Next Follow-Up */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="student-stage-select"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                Stage:
              </label>
              <select
                id="student-stage-select"
                value={student.stage}
                disabled={isSavingProfile}
                onChange={(e) =>
                  void handleSaveProfile({ stage: e.target.value as LeadStage })
                }
                className={`h-9 rounded-lg border px-3 text-xs font-semibold outline-none transition-colors ${
                  STAGE_BADGE_STYLES[student.stage]
                }`}
              >
                {ALL_STAGES.map((stage) => (
                  <option
                    key={stage}
                    value={stage}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {STAGE_LABELS[stage]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/80">
              <CalendarClock className="h-3.5 w-3.5 text-[#0D9488]" />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Follow-Up:
              </span>
              <input
                type="datetime-local"
                aria-label="Next follow-up date"
                disabled={isSavingProfile}
                value={toDateTimeLocalValue(student.nextFollowUpAt)}
                onChange={(e) => {
                  const val = e.target.value;
                  void handleSaveProfile({
                    nextFollowUpAt: val ? new Date(val).toISOString() : null,
                  });
                }}
                className="h-7 bg-transparent text-xs font-medium text-slate-800 outline-none dark:text-slate-100"
              />
              {student.nextFollowUpAt && (
                <button
                  type="button"
                  disabled={isSavingProfile}
                  onClick={() => void handleSaveProfile({ nextFollowUpAt: null })}
                  title="Clear follow-up date"
                  aria-label="Clear follow-up date"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="rounded p-1 hover:bg-rose-100 dark:hover:bg-rose-900/50"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 2-Column 360 Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 xl:col-span-4">
          <StudentProfileCard
            student={student}
            counselors={counselors}
            isSaving={isSavingProfile}
            onSave={handleSaveProfile}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8">
          <StudentTimeline
            activities={student.activities}
            isSubmitting={isSubmittingActivity}
            onCreateActivity={handleCreateActivity}
          />
        </div>
      </div>

      {/* Document Vault & University Applications */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveModuleTab('documents')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeModuleTab === 'documents'
                ? 'bg-[#0B1F3A] text-white dark:bg-[#0D9488]'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Document Vault</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px]">
              {student.documents.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModuleTab('applications')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeModuleTab === 'applications'
                ? 'bg-[#0B1F3A] text-white dark:bg-[#0D9488]'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>University Applications</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px]">
              {student.applications.length}
            </span>
          </button>
        </div>

        <div className="mt-4">
          {activeModuleTab === 'documents' ? (
            <DocumentVaultPanel
              leadId={student.id}
              documents={student.documents}
              onRefreshStudent={loadStudent}
            />
          ) : (
            <StudentApplicationsPanel
              leadId={student.id}
              defaultCountry={student.preferredCountry}
              defaultIntake={student.preferredIntake}
              applications={student.applications}
              onRefreshStudent={loadStudent}
            />
          )}
        </div>
      </div>
    </div>
  );
}
