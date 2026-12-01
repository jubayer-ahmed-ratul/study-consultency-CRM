import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { AddLeadModal } from './AddLeadModal';
import {
  assignLead,
  fetchCounselors,
  fetchLeads,
  updateLeadStage,
} from './leadsApi';
import {
  ALL_SOURCES,
  ALL_STAGES,
  CounselorOption,
  LeadRecord,
  LeadSource,
  LeadStage,
  SOURCE_BADGE_STYLES,
  SOURCE_LABELS,
  STAGE_BADGE_STYLES,
  STAGE_LABELS,
} from './types';
import { WebsiteSyncCard } from './WebsiteSyncCard';

type QuickTab = 'ALL' | 'MINE' | 'UNASSIGNED';

function formatFollowUpDate(dateString: string | null): {
  label: string;
  isOverdue: boolean;
} {
  if (!dateString) {
    return { label: 'Not scheduled', isOverdue: false };
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return { label: 'Not scheduled', isOverdue: false };
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isOverdue = date < todayStart;
  const label = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return { label, isOverdue };
}

export function LeadInboxPage() {
  const { user } = useAuth();
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 15;

  const [quickTab, setQuickTab] = useState<QuickTab>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<LeadStage | ''>('');
  const [sourceFilter, setSourceFilter] = useState<LeadSource | ''>('');
  const [countryFilter, setCountryFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3500);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load counselors once for assignment dropdowns
  useEffect(() => {
    let active = true;
    fetchCounselors()
      .then((data) => {
        if (active) {
          setCounselors(data.counselors);
        }
      })
      .catch(() => {
        // Non-blocking: assignment dropdowns will still work for self-claim
      });

    return () => {
      active = false;
    };
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchLeads({
        search: debouncedSearch || undefined,
        stage: stageFilter || undefined,
        source: sourceFilter || undefined,
        preferredCountry: countryFilter || undefined,
        unassigned: quickTab === 'UNASSIGNED',
        assignedToId: quickTab === 'MINE' && user ? user.id : undefined,
        page,
        limit,
      });

      setLeads(response.leads);
      setTotal(response.pagination.total);
      setTotalPages(response.pagination.totalPages);
      setCountries(response.countries);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load leads right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [
    countryFilter,
    debouncedSearch,
    limit,
    page,
    quickTab,
    sourceFilter,
    stageFilter,
    user,
  ]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const handleTabChange = (tab: QuickTab) => {
    setQuickTab(tab);
    setPage(1);
  };

  const handleStageChange = async (leadId: string, nextStage: LeadStage) => {
    setUpdatingLeadId(leadId);
    setError(null);
    try {
      const { lead } = await updateLeadStage(leadId, nextStage);
      setLeads((prev) =>
        prev.map((item) => (item.id === leadId ? lead : item))
      );
      showToast(`Updated ${lead.fullName} to ${STAGE_LABELS[nextStage]}.`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to update lead stage.'
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleAssignChange = async (
    leadId: string,
    assignedToId: string | null
  ) => {
    setUpdatingLeadId(leadId);
    setError(null);
    try {
      const { lead } = await assignLead(leadId, assignedToId);
      setLeads((prev) =>
        prev.map((item) => (item.id === leadId ? lead : item))
      );
      showToast(
        lead.assignedTo
          ? `Assigned ${lead.fullName} to ${lead.assignedTo.name}.`
          : `Unassigned ${lead.fullName}.`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to update counselor assignment.'
      );
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleLeadCreated = (lead: LeadRecord) => {
    setIsAddModalOpen(false);
    setPage(1);
    void loadLeads();
    showToast(`Added ${lead.fullName} to Lead Inbox.`);
  };

  const handleSimulatedInquiry = (deduplicated: boolean) => {
    setPage(1);
    void loadLeads();
    showToast(
      deduplicated
        ? 'Simulated inquiry matched an existing student and logged an update.'
        : 'Simulated website inquiry received and added to the inbox.'
    );
  };

  const hasActiveFilters = Boolean(
    debouncedSearch || stageFilter || sourceFilter || countryFilter || quickTab !== 'ALL'
  );

  const clearAllFilters = () => {
    setQuickTab('ALL');
    setSearchInput('');
    setDebouncedSearch('');
    setStageFilter('');
    setSourceFilter('');
    setCountryFilter('');
    setPage(1);
  };

  const startRange = total === 0 ? 0 : (page - 1) * limit + 1;
  const endRange = Math.min(page * limit, total);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Lead Inbox
            </h1>
            <span className="inline-flex items-center rounded-full bg-[#0D9488]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] ring-1 ring-[#0D9488]/20 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30">
              {total} {total === 1 ? 'lead' : 'leads'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Triage website, social, and walk-in student inquiries and assign
            counselors.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/40"
        >
          <Plus className="h-4 w-4" />
          Add New Lead
        </button>
      </div>

      {/* Admin/Manager Website Sync Status Card */}
      {isAdminOrManager && (
        <WebsiteSyncCard onSimulated={handleSimulatedInquiry} />
      )}

      {/* Feedback Toast / Error */}
      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 hover:bg-emerald-200/50 dark:hover:bg-emerald-800/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-0.5 hover:bg-rose-200/50 dark:hover:bg-rose-800/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Quick Tabs */}
          <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            {(
              [
                { id: 'ALL', label: 'All Leads' },
                { id: 'MINE', label: 'My Leads' },
                { id: 'UNASSIGNED', label: 'Unassigned' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={[
                  'rounded-md px-3 py-1.5 text-xs font-semibold transition',
                  quickTab === tab.id
                    ? 'bg-white text-[#0B1F3A] shadow-sm dark:bg-slate-950 dark:text-teal-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Dropdown Filters */}
          <div className="flex flex-1 flex-wrap items-center gap-2.5 lg:justify-end">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, phone, email..."
                aria-label="Search leads"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value as LeadStage | '');
                setPage(1);
              }}
              aria-label="Filter by stage"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0D9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">All Stages</option>
              {ALL_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_LABELS[stage]}
                </option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as LeadSource | '');
                setPage(1);
              }}
              aria-label="Filter by source"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0D9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">All Sources</option>
              {ALL_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {SOURCE_LABELS[source]}
                </option>
              ))}
            </select>

            <select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by country"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0D9488] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="">All Countries</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Leads Data Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-[#0D9488]" />
            <p className="text-sm font-medium">Loading student leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Inbox className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No leads match these filters
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {hasActiveFilters
                ? 'Try clearing your search or filter selections to see more leads.'
                : 'Add a walk-in or phone inquiry, or wait for incoming website leads.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0F766E]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Lead
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
              <thead className="bg-slate-50/80 dark:bg-slate-900">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Student
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Target
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Source
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Stage
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Assigned Counselor
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Next Follow-Up
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {leads.map((lead) => {
                  const followUp = formatFollowUpDate(lead.nextFollowUpAt);
                  const isBusy = updatingLeadId === lead.id;

                  return (
                    <tr
                      key={lead.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                    >
                      {/* Student */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {lead.fullName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {lead.phone}
                          </span>
                          {lead.city && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {lead.city}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Target */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {lead.preferredCountry || 'Undecided'}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {[lead.studyLevel, lead.preferredIntake]
                            .filter(Boolean)
                            .join(' • ') || 'Details pending'}
                        </div>
                      </td>

                      {/* Source */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={[
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                            SOURCE_BADGE_STYLES[lead.source],
                          ].join(' ')}
                        >
                          {SOURCE_LABELS[lead.source]}
                        </span>
                      </td>

                      {/* Stage */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <select
                          value={lead.stage}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleStageChange(
                              lead.id,
                              e.target.value as LeadStage
                            )
                          }
                          aria-label={`Stage for ${lead.fullName}`}
                          className={[
                            'cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 disabled:opacity-60',
                            STAGE_BADGE_STYLES[lead.stage],
                          ].join(' ')}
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
                      </td>

                      {/* Assigned Counselor */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isAdminOrManager ? (
                          <select
                            value={lead.assignedToId ?? ''}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleAssignChange(
                                lead.id,
                                e.target.value || null
                              )
                            }
                            aria-label={`Assign counselor for ${lead.fullName}`}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0D9488] focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                          >
                            <option value="">Unassigned</option>
                            {counselors.map((counselor) => (
                              <option key={counselor.id} value={counselor.id}>
                                {counselor.name}
                              </option>
                            ))}
                          </select>
                        ) : lead.assignedTo ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            <UserCheck className="h-3.5 w-3.5 text-[#0D9488] dark:text-teal-400" />
                            {lead.assignedTo.name}
                            {lead.assignedTo.id === user?.id && ' (You)'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy || !user}
                            onClick={() =>
                              user && void handleAssignChange(lead.id, user.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D9488]/40 bg-[#0D9488]/10 px-2.5 py-1 text-xs font-semibold text-[#0F766E] transition hover:bg-[#0D9488] hover:text-white disabled:opacity-60 dark:border-teal-500/40 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-600 dark:hover:text-white"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Claim Lead
                          </button>
                        )}
                      </td>

                      {/* Next Follow-Up */}
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={[
                            'inline-flex items-center gap-1.5 text-xs font-medium',
                            followUp.isOverdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : lead.nextFollowUpAt
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-slate-400 dark:text-slate-500',
                          ].join(' ')}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {followUp.label}
                        </span>
                      </td>

                      {/* Quick Action */}
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          to={`/students/${lead.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0D9488] hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
                        >
                          Open Profile
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400 sm:flex-row">
            <span>
              Showing <strong className="font-semibold">{startRange}</strong> to{' '}
              <strong className="font-semibold">{endRange}</strong> of{' '}
              <strong className="font-semibold">{total}</strong> leads
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <span className="px-2 font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add New Lead Modal */}
      <AddLeadModal
        isOpen={isAddModalOpen}
        counselors={counselors}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={handleLeadCreated}
      />
    </div>
  );
}
