import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Edit3,
  Globe2,
  GraduationCap,
  Loader2,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { ApplicationStatus, ApplicationSummary } from '../students/types';
import { ApplicationModal } from './ApplicationModal';
import {
  ALL_APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_STYLES,
  deleteStudentApplication,
  updateStudentApplication,
} from './applicationsApi';

interface StudentApplicationsPanelProps {
  leadId: string;
  defaultCountry?: string;
  defaultIntake?: string | null;
  applications: ApplicationSummary[];
  onRefreshStudent: () => Promise<void>;
}

export function StudentApplicationsPanel({
  leadId,
  defaultCountry,
  defaultIntake,
  applications,
  onRefreshStudent,
}: StudentApplicationsPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationSummary | null>(null);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingApp(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (app: ApplicationSummary) => {
    setEditingApp(app);
    setIsModalOpen(true);
  };

  const handleStatusChange = async (
    appId: string,
    status: ApplicationStatus
  ) => {
    setBusyAppId(appId);
    setErrorMessage(null);
    try {
      await updateStudentApplication(appId, { status });
      await onRefreshStudent();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to update application status.'
      );
    } finally {
      setBusyAppId(null);
    }
  };

  const handleDelete = async (app: ApplicationSummary) => {
    const confirmed = window.confirm(
      `Delete application for ${app.universityName} (${app.programName})?`
    );
    if (!confirmed) return;

    setBusyAppId(app.id);
    setErrorMessage(null);
    try {
      await deleteStudentApplication(app.id);
      await onRefreshStudent();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to delete application.'
      );
    } finally {
      setBusyAppId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            University Applications
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track submissions, conditional/unconditional offers, and visa outcomes
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Application</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {applications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
          <GraduationCap className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            No university applications yet
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Click &ldquo;Add Application&rdquo; to record a university submission.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {applications.map((app) => {
            const isBusy = busyAppId === app.id;
            return (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {app.universityName}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {app.programName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        APPLICATION_STATUS_STYLES[app.status]
                      }`}
                    >
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Globe2 className="h-3.5 w-3.5 text-[#0D9488]" />
                      {app.country}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#0D9488]" />
                      {app.intake}
                    </span>
                    {app.tuitionFee && (
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="h-3.5 w-3.5 text-[#0D9488]" />
                        {app.tuitionFee}
                      </span>
                    )}
                  </div>

                  {app.appliedDate && (
                    <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                      Applied:{' '}
                      {new Date(app.appliedDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  )}

                  {app.notes && (
                    <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                      {app.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <select
                    aria-label={`Status for ${app.universityName}`}
                    value={app.status}
                    disabled={isBusy}
                    onChange={(e) =>
                      void handleStatusChange(
                        app.id,
                        e.target.value as ApplicationStatus
                      )
                    }
                    className="h-7 rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {ALL_APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {APPLICATION_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleOpenEdit(app)}
                      title="Edit application"
                      aria-label={`Edit ${app.universityName}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(app)}
                      title="Delete application"
                      aria-label={`Delete ${app.universityName}`}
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
              </div>
            );
          })}
        </div>
      )}

      <ApplicationModal
        isOpen={isModalOpen}
        leadId={leadId}
        defaultCountry={defaultCountry}
        defaultIntake={defaultIntake}
        editingApplication={editingApp}
        onClose={() => setIsModalOpen(false)}
        onSaved={onRefreshStudent}
      />
    </div>
  );
}
