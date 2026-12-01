import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe2,
  Loader2,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { AddLeadModal } from '../leads/AddLeadModal';
import { fetchCounselors, fetchLeads } from '../leads/leadsApi';
import {
  ALL_STAGES,
  CounselorOption,
  LeadRecord,
  LeadStage,
  STAGE_BADGE_STYLES,
  STAGE_LABELS,
} from '../leads/types';
import { getFollowUpInfo } from '../pipeline/pipelineConfig';

export function StudentsDirectoryPage() {
  const { user } = useAuth();

  const [students, setStudents] = useState<LeadRecord[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [scopeMode, setScopeMode] = useState<'all' | 'mine'>('all');
  const [stageFilter, setStageFilter] = useState<LeadStage | ''>('');
  const [countryFilter, setCountryFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    const loadCounselors = async () => {
      try {
        const res = await fetchCounselors();
        if (active) {
          setCounselors(res.counselors);
        }
      } catch {
        // Ignore if unavailable
      }
    };
    void loadCounselors();
    return () => {
      active = false;
    };
  }, []);

  const loadStudents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchLeads({
        search: debouncedSearch || undefined,
        stage: stageFilter,
        preferredCountry: countryFilter || undefined,
        assignedToId: scopeMode === 'mine' && user?.id ? user.id : undefined,
        page,
        limit: 20,
      });
      setStudents(res.leads);
      setCountries(res.countries);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Unable to load students.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, stageFilter, countryFilter, scopeMode, user?.id, page]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Students
                </h1>
                <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488] ring-1 ring-inset ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60">
                  {total}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Browse student records and open their 360° counseling profile
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E]"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Student</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => {
                setScopeMode('all');
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                scopeMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              All Students
            </button>
            <button
              type="button"
              onClick={() => {
                setScopeMode('mine');
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                scopeMode === 'mine'
                  ? 'bg-white text-[#0D9488] shadow-sm dark:bg-slate-900 dark:text-teal-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              My Students
            </button>
          </div>

          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone, email..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs text-slate-900 outline-none focus:border-[#0D9488] focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-900"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => {
              setStageFilter(e.target.value as LeadStage | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Stages</option>
            {ALL_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by destination country"
            value={countryFilter}
            onChange={(e) => {
              setCountryFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Countries</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Directory Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
              <span>Loading students...</span>
            </div>
          </div>
        ) : students.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No students match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Counselor</th>
                  <th className="px-4 py-3">Next Follow-Up</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {students.map((student) => {
                  const followUp = getFollowUpInfo(student.nextFollowUpAt);
                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/students/${student.id}`}
                          className="font-semibold text-slate-900 hover:text-[#0D9488] dark:text-white dark:hover:text-teal-400"
                        >
                          {student.fullName}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {student.phone}
                          {student.email ? ` · ${student.email}` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                          <Globe2 className="h-3.5 w-3.5 text-[#0D9488]" />
                          {student.preferredCountry}
                        </span>
                        {(student.studyLevel || student.preferredIntake) && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {[student.studyLevel, student.preferredIntake]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STAGE_BADGE_STYLES[student.stage]
                          }`}
                        >
                          {STAGE_LABELS[student.stage]}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {student.assignedTo?.name || (
                          <span className="text-slate-400 dark:text-slate-500">
                            Unassigned
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {followUp ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${followUp.badgeClass}`}
                          >
                            <CalendarClock className="h-3 w-3" />
                            {followUp.label}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Not scheduled
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/students/${student.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0D9488] hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
                        >
                          <span>View 360° Profile</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-medium hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <AddLeadModal
        isOpen={isAddModalOpen}
        counselors={counselors}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={() => void loadStudents()}
      />
    </div>
  );
}
