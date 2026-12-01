import { FormEvent, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Edit3,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CounselorOption } from '../leads/types';
import { Student360Record, UpdateStudentPayload } from './types';

interface StudentProfileCardProps {
  student: Student360Record;
  counselors: CounselorOption[];
  isSaving: boolean;
  onSave: (payload: UpdateStudentPayload) => Promise<boolean>;
}

const STUDY_LEVELS = ['Bachelors', 'Masters', 'PhD', 'Diploma', 'Foundation'];

export function StudentProfileCard({
  student,
  counselors,
  isSaving,
  onSave,
}: StudentProfileCardProps) {
  const { user } = useAuth();
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState(student.fullName);
  const [email, setEmail] = useState(student.email ?? '');
  const [phone, setPhone] = useState(student.phone);
  const [whatsapp, setWhatsapp] = useState(student.whatsapp ?? '');
  const [city, setCity] = useState(student.city ?? '');
  const [preferredCountry, setPreferredCountry] = useState(
    student.preferredCountry
  );
  const [preferredIntake, setPreferredIntake] = useState(
    student.preferredIntake ?? ''
  );
  const [studyLevel, setStudyLevel] = useState(student.studyLevel ?? '');
  const [englishTest, setEnglishTest] = useState(student.englishTest ?? '');
  const [englishScore, setEnglishScore] = useState(student.englishScore ?? '');
  const [estimatedBudget, setEstimatedBudget] = useState(
    student.estimatedBudget ?? ''
  );
  const [academicSummary, setAcademicSummary] = useState(
    student.academicSummary ?? ''
  );

  useEffect(() => {
    setFullName(student.fullName);
    setEmail(student.email ?? '');
    setPhone(student.phone);
    setWhatsapp(student.whatsapp ?? '');
    setCity(student.city ?? '');
    setPreferredCountry(student.preferredCountry);
    setPreferredIntake(student.preferredIntake ?? '');
    setStudyLevel(student.studyLevel ?? '');
    setEnglishTest(student.englishTest ?? '');
    setEnglishScore(student.englishScore ?? '');
    setEstimatedBudget(student.estimatedBudget ?? '');
    setAcademicSummary(student.academicSummary ?? '');
  }, [student]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSave({
      fullName: fullName.trim(),
      email: email.trim() || null,
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || null,
      city: city.trim() || null,
      preferredCountry: preferredCountry.trim() || 'Undecided',
      preferredIntake: preferredIntake.trim() || null,
      studyLevel: studyLevel.trim() || null,
      englishTest: englishTest.trim() || null,
      englishScore: englishScore.trim() || null,
      estimatedBudget: estimatedBudget.trim() || null,
      academicSummary: academicSummary.trim() || null,
    });
    if (ok) {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setFullName(student.fullName);
    setEmail(student.email ?? '');
    setPhone(student.phone);
    setWhatsapp(student.whatsapp ?? '');
    setCity(student.city ?? '');
    setPreferredCountry(student.preferredCountry);
    setPreferredIntake(student.preferredIntake ?? '');
    setStudyLevel(student.studyLevel ?? '');
    setEnglishTest(student.englishTest ?? '');
    setEnglishScore(student.englishScore ?? '');
    setEstimatedBudget(student.estimatedBudget ?? '');
    setAcademicSummary(student.academicSummary ?? '');
    setIsEditing(false);
  };

  const canClaimSelf =
    !isAdminOrManager && !student.assignedToId && Boolean(user?.id);

  return (
    <div className="space-y-4">
      {/* Counselor Assignment Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <UserCheck className="h-4 w-4 text-[#0D9488]" />
            <span>Assigned Counselor</span>
          </div>
          {canClaimSelf && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() =>
                user?.id && void onSave({ assignedToId: user.id })
              }
              className="rounded-lg bg-[#0D9488] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-50"
            >
              Claim Student
            </button>
          )}
        </div>

        <div className="mt-3">
          {isAdminOrManager ? (
            <select
              aria-label="Assigned counselor"
              value={student.assignedToId ?? ''}
              disabled={isSaving}
              onChange={(e) => {
                const value = e.target.value || null;
                void onSave({ assignedToId: value });
              }}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            >
              <option value="">Unassigned</option>
              {counselors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-800/60">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {student.assignedTo ? student.assignedTo.name : 'Unassigned'}
              </span>
              {student.assignedTo && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {student.assignedTo.email}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contact & Study-Abroad Profile Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Study-Abroad Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Contact details, academic background & target destination
            </p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Phone *
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Optional"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Dhaka"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Preferred Country *
                </label>
                <input
                  type="text"
                  required
                  value={preferredCountry}
                  onChange={(e) => setPreferredCountry(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Preferred Intake
                </label>
                <input
                  type="text"
                  value={preferredIntake}
                  onChange={(e) => setPreferredIntake(e.target.value)}
                  placeholder="e.g. September 2026"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Study Level
                </label>
                <select
                  value={studyLevel}
                  onChange={(e) => setStudyLevel(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Estimated Budget
                </label>
                <input
                  type="text"
                  value={estimatedBudget}
                  onChange={(e) => setEstimatedBudget(e.target.value)}
                  placeholder="e.g. £18,000 / year"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  English Test
                </label>
                <input
                  type="text"
                  value={englishTest}
                  onChange={(e) => setEnglishTest(e.target.value)}
                  placeholder="e.g. IELTS, PTE, MOI"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  English Score
                </label>
                <input
                  type="text"
                  value={englishScore}
                  onChange={(e) => setEnglishScore(e.target.value)}
                  placeholder="e.g. 7.0"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Academic Summary
                </label>
                <textarea
                  rows={3}
                  value={academicSummary}
                  onChange={(e) => setAcademicSummary(e.target.value)}
                  placeholder="Degree, GPA/percentage, institution, work experience..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Contact Info Grid */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="font-medium">{student.phone}</span>
                {student.whatsapp && student.whatsapp !== student.phone && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    (WA: {student.whatsapp})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{student.email || 'No email provided'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{student.city || 'City not specified'}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Globe2 className="h-3.5 w-3.5 text-[#0D9488]" />
                    Destination
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {student.preferredCountry}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-[#0D9488]" />
                    Intake
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {student.preferredIntake || '—'}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <BookOpen className="h-3.5 w-3.5 text-[#0D9488]" />
                    Study Level
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {student.studyLevel || '—'}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Award className="h-3.5 w-3.5 text-[#0D9488]" />
                    English Proficiency
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {student.englishTest
                      ? `${student.englishTest}${student.englishScore ? ` (${student.englishScore})` : ''}`
                      : '—'}
                  </dd>
                </div>

                <div className="col-span-2">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Wallet className="h-3.5 w-3.5 text-[#0D9488]" />
                    Estimated Budget
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {student.estimatedBudget || '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Academic Summary
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {student.academicSummary || 'No academic background recorded yet.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
