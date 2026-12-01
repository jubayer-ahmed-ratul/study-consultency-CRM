import { LeadStage } from '../leads/types';

export interface StageColumnConfig {
  stage: LeadStage;
  label: string;
  dotClass: string;
  headerBorderClass: string;
  countBadgeClass: string;
  dropHighlightClass: string;
}

export const PIPELINE_COLUMNS: StageColumnConfig[] = [
  {
    stage: 'NEW_LEAD',
    label: 'New Lead',
    dotClass: 'bg-sky-500',
    headerBorderClass: 'border-t-sky-500',
    countBadgeClass:
      'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/60',
    dropHighlightClass:
      'border-sky-400 bg-sky-50/60 dark:border-sky-500/70 dark:bg-sky-950/20',
  },
  {
    stage: 'COUNSELED',
    label: 'Counseled',
    dotClass: 'bg-teal-500',
    headerBorderClass: 'border-t-teal-500',
    countBadgeClass:
      'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/60',
    dropHighlightClass:
      'border-teal-400 bg-teal-50/60 dark:border-teal-500/70 dark:bg-teal-950/20',
  },
  {
    stage: 'DOCS_COLLECTED',
    label: 'Docs Collected',
    dotClass: 'bg-violet-500',
    headerBorderClass: 'border-t-violet-500',
    countBadgeClass:
      'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800/60',
    dropHighlightClass:
      'border-violet-400 bg-violet-50/60 dark:border-violet-500/70 dark:bg-violet-950/20',
  },
  {
    stage: 'APPLIED',
    label: 'Applied',
    dotClass: 'bg-indigo-500',
    headerBorderClass: 'border-t-indigo-500',
    countBadgeClass:
      'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/60',
    dropHighlightClass:
      'border-indigo-400 bg-indigo-50/60 dark:border-indigo-500/70 dark:bg-indigo-950/20',
  },
  {
    stage: 'OFFER_RECEIVED',
    label: 'Offer Received',
    dotClass: 'bg-amber-500',
    headerBorderClass: 'border-t-amber-500',
    countBadgeClass:
      'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60',
    dropHighlightClass:
      'border-amber-400 bg-amber-50/60 dark:border-amber-500/70 dark:bg-amber-950/20',
  },
  {
    stage: 'VISA_FILED',
    label: 'Visa Filed',
    dotClass: 'bg-cyan-500',
    headerBorderClass: 'border-t-cyan-500',
    countBadgeClass:
      'bg-cyan-50 text-cyan-700 ring-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:ring-cyan-800/60',
    dropHighlightClass:
      'border-cyan-400 bg-cyan-50/60 dark:border-cyan-500/70 dark:bg-cyan-950/20',
  },
  {
    stage: 'ENROLLED',
    label: 'Enrolled',
    dotClass: 'bg-emerald-500',
    headerBorderClass: 'border-t-emerald-500',
    countBadgeClass:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60',
    dropHighlightClass:
      'border-emerald-400 bg-emerald-50/60 dark:border-emerald-500/70 dark:bg-emerald-950/20',
  },
  {
    stage: 'LOST',
    label: 'Lost',
    dotClass: 'bg-rose-500',
    headerBorderClass: 'border-t-rose-500',
    countBadgeClass:
      'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/60',
    dropHighlightClass:
      'border-rose-400 bg-rose-50/60 dark:border-rose-500/70 dark:bg-rose-950/20',
  },
];

export type FollowUpStatus = 'overdue' | 'today' | 'upcoming';

export interface FollowUpInfo {
  label: string;
  status: FollowUpStatus;
  badgeClass: string;
}

export function getFollowUpInfo(dateStr: string | null): FollowUpInfo | null {
  if (!dateStr) {
    return null;
  }

  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) {
    return null;
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );

  const diffDays = Math.round(
    (startOfTarget.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24)
  );

  const formattedDate = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (diffDays < 0) {
    return {
      label: `Overdue · ${formattedDate}`,
      status: 'overdue',
      badgeClass:
        'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/60',
    };
  }

  if (diffDays === 0) {
    return {
      label: 'Due Today',
      status: 'today',
      badgeClass:
        'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/60',
    };
  }

  return {
    label: formattedDate,
    status: 'upcoming',
    badgeClass:
      'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700',
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
