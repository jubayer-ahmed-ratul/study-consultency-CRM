import { FormEvent, useEffect, useState } from 'react';
import { GraduationCap, Loader2, X } from 'lucide-react';
import { ApiError } from '../../lib/api';
import { ApplicationStatus, ApplicationSummary } from '../students/types';
import {
  ALL_APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  createStudentApplication,
  updateStudentApplication,
} from './applicationsApi';

interface ApplicationModalProps {
  isOpen: boolean;
  leadId: string;
  defaultCountry?: string;
  defaultIntake?: string | null;
  editingApplication: ApplicationSummary | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function toDateInputValue(isoString: string | null): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function ApplicationModal({
  isOpen,
  leadId,
  defaultCountry = '',
  defaultIntake = '',
  editingApplication,
  onClose,
  onSaved,
}: ApplicationModalProps) {
  const [universityName, setUniversityName] = useState('');
  const [country, setCountry] = useState('');
  const [programName, setProgramName] = useState('');
  const [intake, setIntake] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('DRAFT');
  const [tuitionFee, setTuitionFee] = useState('');
  const [appliedDate, setAppliedDate] = useState('');
  const [notes, setNotes] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingApplication) {
      setUniversityName(editingApplication.universityName);
      setCountry(editingApplication.country);
      setProgramName(editingApplication.programName);
      setIntake(editingApplication.intake);
      setStatus(editingApplication.status);
      setTuitionFee(editingApplication.tuitionFee ?? '');
      setAppliedDate(toDateInputValue(editingApplication.appliedDate));
      setNotes(editingApplication.notes ?? '');
    } else {
      setUniversityName('');
      setCountry(defaultCountry !== 'Undecided' ? defaultCountry : '');
      setProgramName('');
      setIntake(defaultIntake ?? '');
      setStatus('DRAFT');
      setTuitionFee('');
      setAppliedDate('');
      setNotes('');
    }
  }, [isOpen, editingApplication, defaultCountry, defaultIntake]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);

    const payload = {
      universityName: universityName.trim(),
      country: country.trim(),
      programName: programName.trim(),
      intake: intake.trim(),
      status,
      tuitionFee: tuitionFee.trim() || null,
      appliedDate: appliedDate ? new Date(appliedDate).toISOString() : null,
      notes: notes.trim() || null,
    };

    try {
      if (editingApplication) {
        await updateStudentApplication(editingApplication.id, payload);
      } else {
        await createStudentApplication(leadId, payload);
      }
      await onSaved();
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to save university application.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
              <GraduationCap className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingApplication
                ? 'Edit University Application'
                : 'Add University Application'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 p-5">
          {errorMessage && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                University Name *
              </label>
              <input
                type="text"
                required
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                placeholder="e.g. University of Leeds"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Country *
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. United Kingdom"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Intake *
              </label>
              <input
                type="text"
                required
                value={intake}
                onChange={(e) => setIntake(e.target.value)}
                placeholder="e.g. September 2026"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Program Name *
              </label>
              <input
                type="text"
                required
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                placeholder="e.g. MSc Data Science and Analytics"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as ApplicationStatus)
                }
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {ALL_APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {APPLICATION_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Tuition Fee
              </label>
              <input
                type="text"
                value={tuitionFee}
                onChange={(e) => setTuitionFee(e.target.value)}
                placeholder="e.g. £26,500 / year"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Applied Date
              </label>
              <input
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Offer conditions, scholarship notes, or portal reference..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {editingApplication ? 'Save Changes' : 'Create Application'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
