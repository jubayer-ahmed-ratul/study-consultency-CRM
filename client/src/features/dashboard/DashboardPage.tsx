import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CalendarCheck2,
  CalendarClock,
  FileCheck2,
  Globe2,
  GraduationCap,
  Inbox,
  Kanban,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { ROLE_LABELS } from '../../types/auth';
import {
  ALL_STAGES,
  STAGE_BADGE_STYLES,
  STAGE_LABELS,
} from '../leads/types';
import {
  DashboardResponse,
  fetchDashboard,
  FollowUpItem,
} from './dashboardApi';

function toWhatsAppDigits(raw: string): string {
  return raw.replace(/\D+/g, '');
}

function formatDueTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function FollowUpList({
  title,
  items,
  emptyMessage,
  variant,
}: {
  title: string;
  items: FollowUpItem[];
  emptyMessage: string;
  variant: 'overdue' | 'today';
}) {
  const isOverdue = variant === 'overdue';

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {isOverdue ? (
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          ) : (
            <CalendarCheck2 className="h-4 w-4 text-[#0D9488]" />
          )}
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isOverdue
              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
              : 'bg-teal-50 text-[#0D9488] dark:bg-teal-950/50 dark:text-teal-300'
          }`}
        >
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {emptyMessage}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const waNumber = item.whatsapp || item.phone;
            const waDigits = waNumber ? toWhatsAppDigits(waNumber) : '';
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-colors hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-teal-700/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/students/${item.id}`}
                      className="truncate text-sm font-semibold text-slate-900 hover:text-[#0D9488] dark:text-white dark:hover:text-teal-400"
                    >
                      {item.fullName}
                    </Link>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        STAGE_BADGE_STYLES[item.stage]
                      }`}
                    >
                      {STAGE_LABELS[item.stage]}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Globe2 className="h-3 w-3 text-[#0D9488]" />
                      {item.preferredCountry}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        isOverdue
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <CalendarClock className="h-3 w-3" />
                      {formatDueTime(item.nextFollowUpAt)}
                    </span>
                    {item.assignedTo && (
                      <span>· {item.assignedTo.name.split(' ')[0]}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.phone && (
                    <a
                      href={`tel:${item.phone}`}
                      title={`Call ${item.fullName}`}
                      aria-label={`Call ${item.fullName}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-teal-300 hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`WhatsApp ${item.fullName}`}
                      aria-label={`WhatsApp ${item.fullName}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const isAdminOrManager =
    user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER';

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchDashboard();
      setData(res);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load dashboard analytics.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (isLoading && !data) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-[#0D9488]" />
          <span>Loading executive dashboard...</span>
        </div>
      </div>
    );
  }

  const maxCountryCount = Math.max(
    1,
    ...(data?.countryBreakdown.map((c) => c.count) ?? [1])
  );
  const maxStageCount = Math.max(
    1,
    ...ALL_STAGES.map((s) => data?.stageBreakdown[s] ?? 0)
  );

  return (
    <div className="space-y-5">
      {/* Executive Welcome Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#09090B] via-[#0B1F3A] to-[#0D9488] p-5 text-white shadow-md">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-200/90">
            {user?.workspace.name || 'StudySphere CRM'} ·{' '}
            {user ? ROLE_LABELS[user.role] : 'Staff'}
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
            Welcome back, {user?.name?.split(' ')[0] || 'Counselor'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-200/80">
            {isAdminOrManager
              ? 'Agency-wide counseling pipeline, follow-up priorities, and team performance.'
              : 'Your assigned student pipeline, due follow-ups, and application progress.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={isLoading}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
            />
          </button>

          <Link
            to="/leads"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25"
          >
            <Inbox className="h-3.5 w-3.5" />
            <span>Lead Inbox</span>
          </Link>

          <Link
            to="/pipeline"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] shadow-sm transition-colors hover:bg-teal-50"
          >
            <Kanban className="h-3.5 w-3.5 text-[#0D9488]" />
            <span>Open Pipeline</span>
          </Link>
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

      {data && (
        <>
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Total Leads
                </span>
                <Users className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {data.kpis.totalLeads}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                In your visible scope
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Pipeline
                </span>
                <TrendingUp className="h-4 w-4 text-[#0D9488]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {data.kpis.activePipelineCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                In counseling & visa flow
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Offers Received
                </span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {data.kpis.offersCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Conditional & unconditional
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Enrolled
                </span>
                <GraduationCap className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {data.kpis.enrolledCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Confirmed visa enrollments
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isAdminOrManager ? 'Unassigned Leads' : 'Verified Docs'}
                </span>
                {isAdminOrManager ? (
                  <UserCheck className="h-4 w-4 text-indigo-500" />
                ) : (
                  <FileCheck2 className="h-4 w-4 text-teal-500" />
                )}
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {isAdminOrManager
                  ? (data.kpis.unassignedLeadsCount ?? 0)
                  : data.kpis.verifiedDocsCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isAdminOrManager
                  ? 'Awaiting counselor claim'
                  : 'Documents verified'}
              </p>
            </div>
          </div>

          {/* Actionable Follow-Up Panels */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <FollowUpList
              title="Overdue Follow-Ups"
              items={data.followUps.overdue}
              emptyMessage="No overdue follow-ups. Great job staying on top of your queue!"
              variant="overdue"
            />
            <FollowUpList
              title="Today's Follow-Ups"
              items={data.followUps.today}
              emptyMessage="No follow-ups scheduled for today."
              variant="today"
            />
          </div>

          {/* Pipeline Stage Distribution & Destination Countries */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Pipeline Stage Distribution
              </h2>
              <div className="mt-4 space-y-2.5">
                {ALL_STAGES.map((stage) => {
                  const count = data.stageBreakdown[stage] ?? 0;
                  const pct = Math.round((count / maxStageCount) * 100);
                  return (
                    <div key={stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {STAGE_LABELS[stage]}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            stage === 'LOST'
                              ? 'bg-rose-500'
                              : stage === 'ENROLLED'
                                ? 'bg-emerald-500'
                                : 'bg-[#0D9488]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Top Destination Countries
              </h2>
              {data.countryBreakdown.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  No destination data available yet.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.countryBreakdown.map((item) => {
                    const pct = Math.round(
                      (item.count / maxCountryCount) * 100
                    );
                    return (
                      <div key={item.country} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                            <Globe2 className="h-3.5 w-3.5 text-[#0D9488]" />
                            {item.country}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#0B1F3A] dark:bg-teal-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Counselor Performance Table (Admin / Manager) */}
          {isAdminOrManager && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
              <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Counselor Workload & Performance
                </h2>
              </div>

              {data.counselorWorkload.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  No active counselors found in this workspace.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                        <th className="px-5 py-3">Counselor</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3 text-right">Assigned Leads</th>
                        <th className="px-5 py-3 text-right">
                          Active Applications
                        </th>
                        <th className="px-5 py-3 text-right">Enrolled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {data.counselorWorkload.map((member) => (
                        <tr
                          key={member.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-3">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {member.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {member.email}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                            {ROLE_LABELS[member.role]}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-800 dark:text-slate-100">
                            {member.assignedLeadsCount}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-800 dark:text-slate-100">
                            {member.activeApplicationsCount}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                              {member.enrolledCount}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
