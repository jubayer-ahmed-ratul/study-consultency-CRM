import { FormEvent, useState } from 'react';
import {
  ArrowRightLeft,
  CalendarClock,
  FileText,
  Globe,
  Loader2,
  MessageSquarePlus,
  PhoneCall,
  Send,
  UserPlus,
  Users,
} from 'lucide-react';
import { ActivityRecord, ActivityType, CreateActivityPayload } from './types';

interface StudentTimelineProps {
  activities: ActivityRecord[];
  isSubmitting: boolean;
  onCreateActivity: (payload: CreateActivityPayload) => Promise<boolean>;
}

const ACTIVITY_META: Record<
  ActivityType,
  {
    label: string;
    badgeClass: string;
    iconBgClass: string;
  }
> = {
  CALL: {
    label: 'Call',
    badgeClass:
      'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60',
    iconBgClass:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
  MEETING: {
    label: 'Meeting',
    badgeClass:
      'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-800/60',
    iconBgClass:
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  },
  NOTE: {
    label: 'Note',
    badgeClass:
      'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    iconBgClass:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  STAGE_CHANGE: {
    label: 'Stage Change',
    badgeClass:
      'bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800/60',
    iconBgClass:
      'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
  },
  ASSIGNMENT: {
    label: 'Assignment',
    badgeClass:
      'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60',
    iconBgClass:
      'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  WEBHOOK_RECEIVED: {
    label: 'Website Sync',
    badgeClass:
      'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800/60',
    iconBgClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  },
};

function ActivityIcon({ type }: { type: ActivityType }) {
  switch (type) {
    case 'CALL':
      return <PhoneCall className="h-4 w-4" />;
    case 'MEETING':
      return <Users className="h-4 w-4" />;
    case 'STAGE_CHANGE':
      return <ArrowRightLeft className="h-4 w-4" />;
    case 'ASSIGNMENT':
      return <UserPlus className="h-4 w-4" />;
    case 'WEBHOOK_RECEIVED':
      return <Globe className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
}

function formatActivityTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function StudentTimeline({
  activities,
  isSubmitting,
  onCreateActivity,
}: StudentTimelineProps) {
  const [activityType, setActivityType] = useState<'CALL' | 'MEETING' | 'NOTE'>(
    'CALL'
  );
  const [content, setContent] = useState('');
  const [nextFollowUpLocal, setNextFollowUpLocal] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      return;
    }

    const payload: CreateActivityPayload = {
      type: activityType,
      content: trimmed,
    };

    if (nextFollowUpLocal) {
      payload.nextFollowUpAt = new Date(nextFollowUpLocal).toISOString();
    }

    const ok = await onCreateActivity(payload);
    if (ok) {
      setContent('');
      setNextFollowUpLocal('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Activity Composer */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-[#0D9488]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Log Activity & Follow-Up
            </h2>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
            {(['CALL', 'MEETING', 'NOTE'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setActivityType(type)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  activityType === type
                    ? 'bg-white text-[#0D9488] shadow-sm dark:bg-slate-900 dark:text-teal-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {ACTIVITY_META[type].label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Write ${ACTIVITY_META[activityType].label.toLowerCase()} summary, counseling outcome, or next steps...`}
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-[#0D9488] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <CalendarClock className="h-4 w-4 text-[#0D9488]" />
            <span>Schedule Next Follow-Up:</span>
            <input
              type="datetime-local"
              value={nextFollowUpLocal}
              onChange={(e) => setNextFollowUpLocal(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <button
            type="submit"
            disabled={isSubmitting || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Log {ACTIVITY_META[activityType].label}</span>
          </button>
        </div>
      </form>

      {/* Chronological Timeline Feed */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Counseling Timeline
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {activities.length} {activities.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No counseling activities logged yet. Use the composer above to record the first call or note.
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => {
              const meta = ACTIVITY_META[activity.type];
              return (
                <div
                  key={activity.id}
                  className="flex gap-3.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800/80"
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.iconBgClass}`}
                  >
                    <ActivityIcon type={activity.type} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {activity.author?.name || 'System'}
                        </span>
                      </div>
                      <time className="text-xs text-slate-400 dark:text-slate-500">
                        {formatActivityTime(activity.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {activity.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
