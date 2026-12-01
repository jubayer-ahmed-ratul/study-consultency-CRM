import { DragEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { AddLeadModal } from '../leads/AddLeadModal';
import {
  fetchCounselors,
  fetchPipelineLeads,
  updateLeadStage,
} from '../leads/leadsApi';
import {
  ALL_SOURCES,
  ALL_STAGES,
  CounselorOption,
  LeadRecord,
  LeadSource,
  LeadStage,
  PipelineResponse,
  SOURCE_LABELS,
} from '../leads/types';
import { PipelineColumn } from './PipelineColumn';
import { PIPELINE_COLUMNS } from './pipelineConfig';

function createEmptyPipeline(): PipelineResponse {
  const stages = ALL_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = [];
      return acc;
    },
    {} as Record<LeadStage, LeadRecord[]>
  );
  const counts = ALL_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = 0;
      return acc;
    },
    {} as Record<LeadStage, number>
  );
  return {
    stages,
    counts,
    totalCount: 0,
    activeCount: 0,
    countries: [],
  };
}

export function PipelinePage() {
  const { user } = useAuth();
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [pipeline, setPipeline] = useState<PipelineResponse>(createEmptyPipeline);
  const [counselors, setCounselors] = useState<CounselorOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [scopeMode, setScopeMode] = useState<'all' | 'mine'>('all');
  const [counselorFilter, setCounselorFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<LeadSource | ''>('');
  const [showLostColumn, setShowLostColumn] = useState(false);

  // Drag & Optimistic Update State
  const [draggingLead, setDraggingLead] = useState<LeadRecord | null>(null);
  const [updatingLeadIds, setUpdatingLeadIds] = useState<Set<string>>(
    () => new Set()
  );

  // Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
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
        // Non-critical for counselors if team endpoint fails
      }
    };
    void loadCounselors();
    return () => {
      active = false;
    };
  }, []);

  const loadPipeline = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const assignedToId =
        scopeMode === 'mine' && user?.id
          ? user.id
          : counselorFilter && counselorFilter !== 'UNASSIGNED'
            ? counselorFilter
            : undefined;
      const unassigned =
        scopeMode === 'all' && counselorFilter === 'UNASSIGNED';

      const data = await fetchPipelineLeads({
        search: debouncedSearch || undefined,
        source: sourceFilter,
        preferredCountry: countryFilter || undefined,
        assignedToId,
        unassigned,
      });

      setPipeline(data);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load student pipeline.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    scopeMode,
    user?.id,
    counselorFilter,
    debouncedSearch,
    sourceFilter,
    countryFilter,
  ]);

  useEffect(() => {
    void loadPipeline();
  }, [loadPipeline]);

  const visibleColumns = useMemo(
    () =>
      showLostColumn
        ? PIPELINE_COLUMNS
        : PIPELINE_COLUMNS.filter((col) => col.stage !== 'LOST'),
    [showLostColumn]
  );

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      scopeMode === 'mine' ||
      counselorFilter ||
      countryFilter ||
      sourceFilter
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setScopeMode('all');
    setCounselorFilter('');
    setCountryFilter('');
    setSourceFilter('');
  };

  const handleMoveStage = async (lead: LeadRecord, targetStage: LeadStage) => {
    if (lead.stage === targetStage || updatingLeadIds.has(lead.id)) {
      return;
    }

    const previousSnapshot = pipeline;
    const sourceStage = lead.stage;
    const optimisticLead: LeadRecord = {
      ...lead,
      stage: targetStage,
      updatedAt: new Date().toISOString(),
    };

    // Optimistic move
    setErrorMessage(null);
    setUpdatingLeadIds((prev) => {
      const next = new Set(prev);
      next.add(lead.id);
      return next;
    });

    setPipeline((prev) => {
      const nextSourceList = prev.stages[sourceStage].filter(
        (item) => item.id !== lead.id
      );
      const nextTargetList = [
        optimisticLead,
        ...prev.stages[targetStage].filter((item) => item.id !== lead.id),
      ];
      const nextCounts = {
        ...prev.counts,
        [sourceStage]: Math.max(0, prev.counts[sourceStage] - 1),
        [targetStage]: prev.counts[targetStage] + 1,
      };
      return {
        ...prev,
        stages: {
          ...prev.stages,
          [sourceStage]: nextSourceList,
          [targetStage]: nextTargetList,
        },
        counts: nextCounts,
        activeCount: prev.totalCount - nextCounts.LOST,
      };
    });

    try {
      const { lead: serverLead } = await updateLeadStage(lead.id, targetStage);
      setPipeline((prev) => ({
        ...prev,
        stages: {
          ...prev.stages,
          [targetStage]: prev.stages[targetStage].map((item) =>
            item.id === serverLead.id ? serverLead : item
          ),
        },
      }));
    } catch (error) {
      // Rollback on failure
      setPipeline(previousSnapshot);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Failed to update stage. Changes have been reverted.'
      );
    } finally {
      setUpdatingLeadIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  };

  const handleDragStartCard = (
    event: DragEvent<HTMLDivElement>,
    lead: LeadRecord
  ) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', lead.id);
    setDraggingLead(lead);
  };

  const handleDragEndCard = () => {
    setDraggingLead(null);
  };

  const handleDropLead = (targetStage: LeadStage) => {
    if (!draggingLead) {
      return;
    }
    const leadToMove = draggingLead;
    setDraggingLead(null);
    void handleMoveStage(leadToMove, targetStage);
  };

  const handleLeadCreated = () => {
    void loadPipeline();
  };

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Top Control Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Student Pipeline
            </h1>
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0D9488] ring-1 ring-inset ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60">
              {pipeline.activeCount} Active
            </span>
            {pipeline.counts.LOST > 0 && (
              <span className="hidden items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 sm:inline-flex dark:bg-slate-800 dark:text-slate-300">
                {pipeline.counts.LOST} Lost
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Show/Hide Lost Column Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={showLostColumn}
              onClick={() => setShowLostColumn((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                showLostColumn
                  ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {showLostColumn ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
              <span>{showLostColumn ? 'Hide Lost' : 'Show Lost'}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadPipeline()}
              disabled={isLoading}
              title="Refresh pipeline"
              aria-label="Refresh pipeline"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E]"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Lead</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Bar */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800/80">
          {/* All Leads / My Leads Toggle */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => setScopeMode('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                scopeMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              All Leads
            </button>
            <button
              type="button"
              onClick={() => {
                setScopeMode('mine');
                setCounselorFilter('');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                scopeMode === 'mine'
                  ? 'bg-white text-[#0D9488] shadow-sm dark:bg-slate-900 dark:text-teal-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              My Leads
            </button>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search student, phone, email..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-[#0D9488] focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-900"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Counselor Filter (Admin / Manager) */}
          {isAdminOrManager && (
            <select
              aria-label="Filter by counselor"
              value={scopeMode === 'mine' ? '' : counselorFilter}
              disabled={scopeMode === 'mine'}
              onChange={(e) => setCounselorFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-[#0D9488] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              <option value="">All Counselors</option>
              <option value="UNASSIGNED">Unassigned Only</option>
              {counselors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {/* Country Filter */}
          <select
            aria-label="Filter by destination country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Countries</option>
            {pipeline.countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>

          {/* Source Filter */}
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as LeadSource | '')}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 outline-none transition-colors focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="">All Sources</option>
            {ALL_SOURCES.map((source) => (
              <option key={source} value={source}>
                {SOURCE_LABELS[source]}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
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

      {/* Kanban Board */}
      <div className="relative flex-1 overflow-hidden">
        {isLoading && pipeline.totalCount === 0 ? (
          <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
              <span>Loading student pipeline...</span>
            </div>
          </div>
        ) : (
          <div className="flex h-full gap-3.5 overflow-x-auto pb-3">
            {visibleColumns.map((colConfig) => (
              <PipelineColumn
                key={colConfig.stage}
                config={colConfig}
                leads={pipeline.stages[colConfig.stage]}
                count={pipeline.counts[colConfig.stage]}
                draggingLeadId={draggingLead?.id ?? null}
                updatingLeadIds={updatingLeadIds}
                onDragStartCard={handleDragStartCard}
                onDragEndCard={handleDragEndCard}
                onDropLead={handleDropLead}
                onMoveStage={(lead, targetStage) =>
                  void handleMoveStage(lead, targetStage)
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Lead Modal */}
      <AddLeadModal
        isOpen={isAddModalOpen}
        counselors={counselors}
        onClose={() => setIsAddModalOpen(false)}
        onCreated={handleLeadCreated}
      />
    </div>
  );
}
