import { DragEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  Globe2,
  GripVertical,
} from 'lucide-react';
import {
  ALL_STAGES,
  LeadRecord,
  LeadStage,
  SOURCE_BADGE_STYLES,
  SOURCE_LABELS,
  STAGE_LABELS,
} from '../leads/types';
import { getFollowUpInfo, getInitials } from './pipelineConfig';

interface PipelineCardProps {
  lead: LeadRecord;
  isDragging: boolean;
  isUpdating: boolean;
  onDragStart: (event: DragEvent<HTMLDivElement>, lead: LeadRecord) => void;
  onDragEnd: () => void;
  onMoveStage: (lead: LeadRecord, targetStage: LeadStage) => void;
}

export function PipelineCard({
  lead,
  isDragging,
  isUpdating,
  onDragStart,
  onDragEnd,
  onMoveStage,
}: PipelineCardProps) {
  const followUp = getFollowUpInfo(lead.nextFollowUpAt);
  const currentStageIndex = ALL_STAGES.indexOf(lead.stage);
  const prevStage =
    currentStageIndex > 0 ? ALL_STAGES[currentStageIndex - 1] : null;
  const nextStage =
    currentStageIndex >= 0 && currentStageIndex < ALL_STAGES.length - 1
      ? ALL_STAGES[currentStageIndex + 1]
      : null;

  const destinationMeta = [lead.studyLevel, lead.preferredIntake]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      draggable={!isUpdating}
      onDragStart={(e) => onDragStart(e, lead)}
      onDragEnd={onDragEnd}
      className={`group rounded-xl border bg-white p-3.5 shadow-sm transition-all dark:bg-[#0F172A] ${
        isDragging
          ? 'scale-[0.98] border-teal-500 opacity-50 shadow-md ring-2 ring-teal-500/30'
          : 'border-slate-200/90 hover:border-teal-300 hover:shadow dark:border-slate-800 dark:hover:border-teal-700/70'
      } ${isUpdating ? 'pointer-events-none opacity-70' : 'cursor-grab active:cursor-grabbing'}`}
    >
      {/* Card Header: Student Name & Drag Handle */}
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/students/${lead.id}`}
          draggable={false}
          className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors hover:text-[#0D9488] dark:text-slate-100 dark:hover:text-teal-400"
        >
          {lead.fullName}
        </Link>
        <span
          className="mt-0.5 shrink-0 text-slate-300 transition-colors group-hover:text-slate-400 dark:text-slate-600 dark:group-hover:text-slate-500"
          aria-hidden="true"
        >
          <GripVertical className="h-4 w-4" />
        </span>
      </div>

      {/* Destination + Study Level / Intake */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Globe2 className="h-3 w-3 text-[#0D9488] dark:text-teal-400" />
          {lead.preferredCountry}
        </span>
        {destinationMeta && (
          <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-800/50 dark:text-slate-300 dark:ring-slate-700/70">
            {destinationMeta}
          </span>
        )}
      </div>

      {/* Badges Row: English Score & Source */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {lead.englishTest && (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700 ring-1 ring-inset ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-800/60">
            <Award className="h-3 w-3" />
            {lead.englishTest}
            {lead.englishScore ? ` ${lead.englishScore}` : ''}
          </span>
        )}
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
            SOURCE_BADGE_STYLES[lead.source]
          }`}
        >
          {SOURCE_LABELS[lead.source]}
        </span>
      </div>

      {/* Follow-up & Counselor Row */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
        <div className="flex min-w-0 items-center gap-1.5">
          {lead.assignedTo ? (
            <span
              title={`Assigned to ${lead.assignedTo.name}`}
              className="inline-flex items-center gap-1.5 truncate text-xs text-slate-600 dark:text-slate-300"
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B1F3A] text-[10px] font-semibold text-white dark:bg-teal-900 dark:text-teal-100">
                {getInitials(lead.assignedTo.name)}
              </span>
              <span className="truncate font-medium">
                {lead.assignedTo.name.split(' ')[0]}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Unassigned
            </span>
          )}
        </div>

        {followUp && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${followUp.badgeClass}`}
          >
            <CalendarClock className="h-3 w-3" />
            {followUp.label}
          </span>
        )}
      </div>

      {/* Quick-Move Controls (Touch & Trackpad Friendly) */}
      <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800/80">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!prevStage || isUpdating}
            onClick={() => prevStage && onMoveStage(lead, prevStage)}
            title={
              prevStage ? `Move back to ${STAGE_LABELS[prevStage]}` : 'First stage'
            }
            aria-label={
              prevStage ? `Move back to ${STAGE_LABELS[prevStage]}` : 'First stage'
            }
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:bg-teal-950/60 dark:hover:text-teal-300"
          >
            <ArrowLeft className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={!nextStage || isUpdating}
            onClick={() => nextStage && onMoveStage(lead, nextStage)}
            title={
              nextStage ? `Move forward to ${STAGE_LABELS[nextStage]}` : 'Last stage'
            }
            aria-label={
              nextStage ? `Move forward to ${STAGE_LABELS[nextStage]}` : 'Last stage'
            }
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:bg-teal-950/60 dark:hover:text-teal-300"
          >
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <select
          aria-label={`Change stage for ${lead.fullName}`}
          value={lead.stage}
          disabled={isUpdating}
          onChange={(e) => {
            const targetStage = e.target.value as LeadStage;
            if (targetStage !== lead.stage) {
              onMoveStage(lead, targetStage);
            }
          }}
          className="h-6 max-w-[138px] rounded-md border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-medium text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-[#0D9488] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:focus:border-teal-500"
        >
          {ALL_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
