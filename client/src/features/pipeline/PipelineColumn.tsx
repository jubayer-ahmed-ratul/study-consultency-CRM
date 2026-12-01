import { DragEvent, useState } from 'react';
import { LeadRecord, LeadStage } from '../leads/types';
import { PipelineCard } from './PipelineCard';
import { StageColumnConfig } from './pipelineConfig';

interface PipelineColumnProps {
  config: StageColumnConfig;
  leads: LeadRecord[];
  count: number;
  draggingLeadId: string | null;
  updatingLeadIds: Set<string>;
  onDragStartCard: (event: DragEvent<HTMLDivElement>, lead: LeadRecord) => void;
  onDragEndCard: () => void;
  onDropLead: (targetStage: LeadStage) => void;
  onMoveStage: (lead: LeadRecord, targetStage: LeadStage) => void;
}

export function PipelineColumn({
  config,
  leads,
  count,
  draggingLeadId,
  updatingLeadIds,
  onDragStartCard,
  onDragEndCard,
  onDropLead,
  onMoveStage,
}: PipelineColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    onDropLead(config.stage);
  };

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={`${config.label} stage column`}
      className={`flex h-full min-h-[460px] w-[300px] shrink-0 flex-col rounded-xl border border-t-4 transition-colors ${
        config.headerBorderClass
      } ${
        isDragOver
          ? config.dropHighlightClass
          : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
      }`}
    >
      {/* Column Header */}
      <header className="flex items-center justify-between border-b border-slate-200/70 px-3.5 py-3 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${config.dotClass}`}
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {config.label}
          </h2>
        </div>
        <span
          className={`inline-flex min-w-[24px] items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${config.countBadgeClass}`}
        >
          {count}
        </span>
      </header>

      {/* Scrollable Cards List */}
      <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto p-2.5">
        {leads.length === 0 ? (
          <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 px-3 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
            {isDragOver ? 'Drop student here' : 'No students in this stage'}
          </div>
        ) : (
          leads.map((lead) => (
            <PipelineCard
              key={lead.id}
              lead={lead}
              isDragging={draggingLeadId === lead.id}
              isUpdating={updatingLeadIds.has(lead.id)}
              onDragStart={onDragStartCard}
              onDragEnd={onDragEndCard}
              onMoveStage={onMoveStage}
            />
          ))
        )}
      </div>
    </section>
  );
}
