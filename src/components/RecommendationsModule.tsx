import { useState } from 'react';
import type { CompleteAuditReport, PriorityLevel, RecommendationStatus } from '../types/audit';

interface RecommendationsModuleProps {
  report: CompleteAuditReport;
  onUpdateStatus: (recId: string, status: RecommendationStatus) => void;
}

const PRIORITY_GROUPS: { key: PriorityLevel; label: string }[] = [
  { key: 'critical', label: 'Critical Fixes' },
  { key: 'high', label: 'High-Priority Improvements' },
  { key: 'medium', label: 'Medium-Priority Improvements' },
  { key: 'long_term', label: 'Long-Term Growth Opportunities' },
];

export function RecommendationsModule({ report, onUpdateStatus }: RecommendationsModuleProps) {
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RecommendationStatus>('all');

  const visible = report.recommendations.filter((r) => {
    const pMatch = priorityFilter === 'all' || r.priority === priorityFilter;
    const sMatch = statusFilter === 'all' || r.status === statusFilter;
    return pMatch && sMatch;
  });

  const completedCount = report.recommendations.filter((r) => r.status === 'completed').length;
  const totalCount = report.recommendations.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Actionable Recommendation Centre</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Prioritized step-by-step improvements. Track execution status directly inside your report.
          </p>
        </div>
        <div className="text-xs text-[#A3A3A3]">
          Progress:{' '}
          <span className="font-mono font-semibold text-[#FFD600] tabular-nums">
            {completedCount}/{totalCount}
          </span>{' '}
          completed
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#141414] border border-[#242424] p-1">
          <button
            type="button"
            onClick={() => setPriorityFilter('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              priorityFilter === 'all' ? 'bg-[#FFD600] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
            }`}
          >
            All Priorities
          </button>
          {PRIORITY_GROUPS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setPriorityFilter(g.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                priorityFilter === g.key ? 'bg-[#FFD600] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              {g.key.replace('_', ' ')}
            </button>
          ))}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | RecommendationStatus)}
          className="rounded-lg border border-[#2A2A2A] bg-[#141414] px-3 py-2 text-xs text-white focus:border-[#FFD600] focus:outline-none"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-[#242424] bg-[#141414] p-10 text-center text-sm text-[#A3A3A3]">
          No recommendations match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((rec) => (
            <div key={rec.id} className="rounded-xl border border-[#242424] bg-[#141414] p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#A3A3A3]">
                    <span
                      className={
                        rec.priority === 'critical'
                          ? 'text-red-400 font-medium'
                          : rec.priority === 'high'
                            ? 'text-[#FFD600] font-medium'
                            : 'text-[#D4D4D4]'
                      }
                    >
                      {rec.priority.replace('_', ' ')}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{rec.module}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Difficulty: {rec.difficulty}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{rec.title}</h3>
                  <p className="text-xs text-[#22C55E]">Expected impact: {rec.expectedImpact}</p>
                </div>

                {/* Interactive Status Switch */}
                <div className="flex gap-1 rounded-lg bg-[#0D0D0D] border border-[#222222] p-1 shrink-0 w-fit">
                  {(
                    [
                      { key: 'pending', label: 'Pending' },
                      { key: 'in_progress', label: 'In Progress' },
                      { key: 'completed', label: 'Completed' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => onUpdateStatus(rec.id, st.key)}
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        rec.status === st.key
                          ? st.key === 'completed'
                            ? 'bg-[#22C55E] text-[#080808]'
                            : st.key === 'in_progress'
                              ? 'bg-[#FFD600] text-[#080808]'
                              : 'bg-[#2E2E2E] text-white'
                          : 'text-[#737373] hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 text-sm text-[#D4D4D4] pt-2 border-t border-[#222222]">
                <div>
                  <div className="text-xs font-medium text-[#737373] mb-1">Problem Identified</div>
                  <p>{rec.problem}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#737373] mb-1">Why It Matters</div>
                  <p>{rec.whyItMatters}</p>
                </div>
              </div>

              <div className="text-sm text-[#D4D4D4]">
                <div className="text-xs font-medium text-[#FFD600] mb-1">Recommended Solution & Steps</div>
                <p className="mb-2">{rec.solution}</p>
                <ol className="space-y-1 text-xs text-[#A3A3A3] list-decimal list-inside">
                  {rec.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
