import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  FileCheck2,
  Globe2,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { ApiError } from '../../lib/api';
import { ApplicationStatus } from '../students/types';
import {
  ALL_APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_STYLES,
  fetchGlobalApplications,
  GlobalApplicationRecord,
  updateStudentApplication,
} from './applicationsApi';

export function ApplicationsTrackerPage() {
  const [applications, setApplications] = useState<GlobalApplicationRecord[]>(
    []
  );
  const [countries, setCountries] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | ''>('');
  const [countryFilter, setCountryFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchGlobalApplications({
        search: debouncedSearch || undefined,
        status: statusFilter,
        country: countryFilter || undefined,
      });
      setApplications(res.applications);
      setCountries(res.countries);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load applications.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, countryFilter]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleStatusChange = async (
    appId: string,
    status: ApplicationStatus
  ) => {
    setBusyAppId(appId);
    setErrorMessage(null);
    try {
      await updateStudentApplication(appId, { status });
      setApplications((prev) =>
        prev.map((item) => (item.id === appId ? { ...item, status } : item))
      );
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

  return (
    <div className="space-y-4">
      {/* Header & Filter Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] dark:bg-teal-950/60 dark:text-teal-300">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Applications Tracker
                </h1>
                <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488] ring-1 ring-inset ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60">
                  {applications.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monitor university submissions, offer letters, and visa milestones across students
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search student, university, program..."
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
            aria-label="Filter by application status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ApplicationStatus | '')
            }
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Statuses</option>
            {ALL_APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {APPLICATION_STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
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

      {/* Applications Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
              <span>Loading applications...</span>
            </div>
          </div>
        ) : applications.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No university applications match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">University & Program</th>
                  <th className="px-4 py-3">Country & Intake</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Update Status</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/students/${app.lead.id}`}
                        className="font-semibold text-slate-900 hover:text-[#0D9488] dark:text-white dark:hover:text-teal-400"
                      >
                        {app.lead.fullName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {app.lead.assignedTo?.name || 'Unassigned'}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {app.universityName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {app.programName}
                        {app.tuitionFee ? ` · ${app.tuitionFee}` : ''}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                        <Globe2 className="h-3.5 w-3.5 text-[#0D9488]" />
                        {app.country}
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {app.intake}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          APPLICATION_STATUS_STYLES[app.status]
                        }`}
                      >
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <select
                        aria-label={`Update status for ${app.universityName}`}
                        value={app.status}
                        disabled={busyAppId === app.id}
                        onChange={(e) =>
                          void handleStatusChange(
                            app.id,
                            e.target.value as ApplicationStatus
                          )
                        }
                        className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {ALL_APPLICATION_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {APPLICATION_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/students/${app.lead.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0D9488] hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
