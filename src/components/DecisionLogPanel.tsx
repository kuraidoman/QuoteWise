import type { DecisionLogEntry } from '../types';

interface DecisionLogPanelProps {
  entries: DecisionLogEntry[];
}

export function DecisionLogPanel({ entries }: DecisionLogPanelProps) {
  return (
    <section
      aria-labelledby="decision-log-heading"
      className="flex flex-col bg-surface border border-line rounded-2xl p-6 h-full"
    >
      <div className="pb-3.5 border-b border-line flex items-baseline justify-between gap-2">
        <div>
          <h2 id="decision-log-heading" className="text-lg font-extrabold text-cmyk-m-ink">
            Decision Log
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Session-only record. Cleared when this browser tab closes.
          </p>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted tabular-nums whitespace-nowrap shrink-0">
          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="flex-1 min-h-[210px] max-h-[340px] overflow-y-auto py-4">
        {entries.length === 0 ? (
          <p className="text-xs leading-relaxed text-ink-muted">
            No human decisions logged yet. Approve the shortlist, override with a written reason, or
            request a human review after running an evaluation.
          </p>
        ) : (
          <ol className="divide-y divide-line" aria-label="Session decision log entries">
            {entries.map((entry) => (
              <li key={entry.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wider font-bold ${
                      entry.action === 'Approved shortlist'
                        ? 'text-cmyk-c-ink'
                        : entry.action === 'Overridden'
                        ? 'text-cmyk-y-ink'
                        : 'text-cmyk-m-ink'
                    }`}
                  >
                    {entry.action}
                  </span>
                  <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                    {entry.rfqCode} · {entry.timestamp}
                  </span>
                </div>
                {entry.supplierCode && (
                  <p className="text-xs text-ink font-semibold">Scope: {entry.supplierCode}</p>
                )}
                <p className="text-xs text-ink-secondary leading-snug">{entry.shortlistSummary}</p>
                {entry.reason && (
                  <p className="text-xs text-ink bg-canvas border border-line rounded-xl px-3 py-2 mt-1 leading-snug">
                    <span className="font-semibold">Reason:</span> {entry.reason}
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
