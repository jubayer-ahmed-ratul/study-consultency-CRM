import { FormEvent, useState } from 'react';
import { Loader2, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { createLead } from './leadsApi';
import {
  ALL_SOURCES,
  CounselorOption,
  LeadRecord,
  LeadSource,
  SOURCE_LABELS,
} from './types';

interface AddLeadModalProps {
  isOpen: boolean;
  counselors: CounselorOption[];
  onClose: () => void;
  onCreated: (lead: LeadRecord) => void;
}

const DESTINATION_SUGGESTIONS = [
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'United States',
  'Malaysia',
  'Ireland',
  'New Zealand',
];

const STUDY_LEVELS = ['Bachelors', 'Masters', 'PhD', 'Diploma', 'Foundation'];

export function AddLeadModal({
  isOpen,
  counselors,
  onClose,
  onCreated,
}: AddLeadModalProps) {
  const { user } = useAuth();
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [preferredCountry, setPreferredCountry] = useState('');
  const [preferredIntake, setPreferredIntake] = useState('');
  const [studyLevel, setStudyLevel] = useState('');
  const [source, setSource] = useState<LeadSource>('WALK_IN');
  const [englishTest, setEnglishTest] = useState('');
  const [englishScore, setEnglishScore] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [academicSummary, setAcademicSummary] = useState('');
  const [assignedToId, setAssignedToId] = useState<string>('');
  const [nextFollowUpAt, setNextFollowUpAt] = useState('');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setWhatsapp('');
    setEmail('');
    setCity('');
    setPreferredCountry('');
    setPreferredIntake('');
    setStudyLevel('');
    setSource('WALK_IN');
    setEnglishTest('');
    setEnglishScore('');
    setEstimatedBudget('');
    setAcademicSummary('');
    setAssignedToId('');
    setNextFollowUpAt('');
    setNote('');
    setError(null);
  };

  const handleClose = () => {
    if (!submitting) {
      resetForm();
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Student full name is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    setSubmitting(true);
    try {
      const { lead } = await createLead({
        fullName: fullName.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || undefined,
        email: email.trim() || undefined,
        city: city.trim() || undefined,
        preferredCountry: preferredCountry.trim() || undefined,
        preferredIntake: preferredIntake.trim() || undefined,
        studyLevel: studyLevel.trim() || undefined,
        academicSummary: academicSummary.trim() || undefined,
        englishTest: englishTest.trim() || undefined,
        englishScore: englishScore.trim() || undefined,
        estimatedBudget: estimatedBudget.trim() || undefined,
        source,
        assignedToId: assignedToId || null,
        nextFollowUpAt: nextFollowUpAt || undefined,
        note: note.trim() || undefined,
      });

      resetForm();
      onCreated(lead);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to create lead. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500';
  const labelClass =
    'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-lead-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#09090B]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D9488]/15 text-[#0D9488] dark:text-teal-400">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="add-lead-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-white"
              >
                Add New Student Lead
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Record a walk-in, phone, or WhatsApp inquiry into the inbox.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="lead-fullName" className={labelClass}>
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="lead-fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nafisa Tabassum"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="lead-phone" className={labelClass}>
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +8801712345678"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="lead-whatsapp" className={labelClass}>
                  WhatsApp Number
                </label>
                <input
                  id="lead-whatsapp"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Same as phone if blank"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-email" className={labelClass}>
                  Email Address
                </label>
                <input
                  id="lead-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-city" className={labelClass}>
                  City
                </label>
                <input
                  id="lead-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Dhaka"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-source" className={labelClass}>
                  Inquiry Source
                </label>
                <select
                  id="lead-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className={inputClass}
                >
                  {ALL_SOURCES.map((item) => (
                    <option key={item} value={item}>
                      {SOURCE_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lead-country" className={labelClass}>
                  Preferred Country
                </label>
                <input
                  id="lead-country"
                  type="text"
                  list="destination-suggestions"
                  value={preferredCountry}
                  onChange={(e) => setPreferredCountry(e.target.value)}
                  placeholder="e.g. United Kingdom"
                  className={inputClass}
                />
                <datalist id="destination-suggestions">
                  {DESTINATION_SUGGESTIONS.map((country) => (
                    <option key={country} value={country} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="lead-studyLevel" className={labelClass}>
                  Study Level
                </label>
                <select
                  id="lead-studyLevel"
                  value={studyLevel}
                  onChange={(e) => setStudyLevel(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select level</option>
                  {STUDY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lead-intake" className={labelClass}>
                  Preferred Intake
                </label>
                <input
                  id="lead-intake"
                  type="text"
                  value={preferredIntake}
                  onChange={(e) => setPreferredIntake(e.target.value)}
                  placeholder="e.g. September 2026"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-followUp" className={labelClass}>
                  Next Follow-Up Date
                </label>
                <input
                  id="lead-followUp"
                  type="date"
                  value={nextFollowUpAt}
                  onChange={(e) => setNextFollowUpAt(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-englishTest" className={labelClass}>
                  English Test
                </label>
                <input
                  id="lead-englishTest"
                  type="text"
                  value={englishTest}
                  onChange={(e) => setEnglishTest(e.target.value)}
                  placeholder="e.g. IELTS / PTE / MOI"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-englishScore" className={labelClass}>
                  English Score
                </label>
                <input
                  id="lead-englishScore"
                  type="text"
                  value={englishScore}
                  onChange={(e) => setEnglishScore(e.target.value)}
                  placeholder="e.g. 7.0 overall"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-budget" className={labelClass}>
                  Estimated Budget
                </label>
                <input
                  id="lead-budget"
                  type="text"
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  placeholder="e.g. GBP 16,000 / year"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lead-assignee" className={labelClass}>
                  Assign Counselor
                </label>
                {isAdminOrManager ? (
                  <select
                    id="lead-assignee"
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Leave Unassigned</option>
                    {counselors.map((counselor) => (
                      <option key={counselor.id} value={counselor.id}>
                        {counselor.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    id="lead-assignee"
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Leave Unassigned</option>
                    {user && <option value={user.id}>Assign to Me ({user.name})</option>}
                  </select>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="lead-academic" className={labelClass}>
                Academic Background
              </label>
              <input
                id="lead-academic"
                type="text"
                value={academicSummary}
                onChange={(e) => setAcademicSummary(e.target.value)}
                placeholder="e.g. BSc in CSE, BRAC University (CGPA 3.65)"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="lead-note" className={labelClass}>
                Initial Counseling Note
              </label>
              <textarea
                id="lead-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Key inquiry details, scholarship interest, or follow-up plan..."
                className={inputClass}
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F766E] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Saving Lead...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
