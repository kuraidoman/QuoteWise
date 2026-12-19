import type { DecisionLogEntry } from '../types';

interface DecisionLogPanelProps {
  entries: DecisionLogEntry[];
}

export function DecisionLogPanel({ entries }: DecisionLogPanelProps) {
  return (
    <section
      aria-labelledby="decision-log-heading"
      className="flex flex-col bg-surface border border-line rounded-xl p-5 h-full"
    >
      <div className="pb-3 border-b border-line flex items-baseline justify-between gap-2">
        <div>
          <h2 id="decision-log-heading" className="text-base font-semibold text-ink">
            Decision Log
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Session-only record. Cleared when this browser tab closes.
          </p>
        </div>
        <span className="text-xs font-mono text-ink-muted tabular-nums whitespace-nowrap shrink-0">
          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="flex-1 min-h-[200px] max-h-[340px] overflow-y-auto py-4">
        {entries.length === 0 ? (
          <p className="text-xs leading-relaxed text-ink-muted">
            No human decisions logged yet. Approve the shortlist, override with a written reason, or
            request a human review after running an evaluation.
          </p>
        ) : (
          <ol className="divide-y divide-line" aria-label="Session decision log entries">
            {entries.map((entry) => (
              <li key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      entry.action === 'Approved shortlist'
                        ? 'text-emerald-800'
                        : entry.action === 'Overridden'
                        ? 'text-amber-800'
                        : 'text-accent'
                    }`}
                  >
                    {entry.action}
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                    {entry.rfqCode} · {entry.timestamp}
                  </span>
                </div>
                {entry.supplierCode && (
                  <p className="text-xs text-ink font-medium">Scope: {entry.supplierCode}</p>
                )}
                <p className="text-xs text-ink-secondary leading-snug">{entry.shortlistSummary}</p>
                {entry.reason && (
                  <p className="text-xs text-ink bg-canvas border border-line rounded-md px-2.5 py-1.5 mt-1 leading-snug">
                    <span className="font-medium">Reason:</span> {entry.reason}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
