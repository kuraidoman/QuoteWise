import {
  AlertTriangle,
  Ban,
  Calculator,
  CheckCircle2,
  FileWarning,
  Mail,
  PackageMinus,
  Scale,
  ShieldAlert,
  ShieldOff,
  SlidersHorizontal,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import type { EvaluationFlag, EvaluationResult, FlagCategory } from '../types';

interface EvaluationResultsProps {
  evaluation: EvaluationResult;
  noticesLoading: boolean;
  onApprove: () => void;
  onOverride: (reason: string) => void;
  onOpenHumanReview: () => void;
  onDraftNotices: () => void;
}

const FLAG_META: Record<
  FlagCategory,
  {
    label: string;
    classes: string;
    Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  incompatible_spec: {
    label: 'Incompatible spec',
    classes: 'bg-red-50 border-red-200 text-red-900',
    Icon: Ban,
  },
  missing_info: {
    label: 'Missing info',
    classes: 'bg-amber-50 border-amber-200 text-amber-900',
    Icon: FileWarning,
  },
  partial_quantity: {
    label: 'Partial quantity',
    classes: 'bg-orange-50 border-orange-200 text-orange-900',
    Icon: PackageMinus,
  },
  moq_above_requested: {
    label: 'MOQ above requested',
    classes: 'bg-orange-50 border-orange-200 text-orange-900',
    Icon: AlertTriangle,
  },
  personal_data: {
    label: 'Personal data redacted',
    classes: 'bg-rose-50 border-rose-200 text-rose-900',
    Icon: ShieldAlert,
  },
  quote_instruction: {
    label: 'Quote instruction ignored',
    classes: 'bg-purple-50 border-purple-200 text-purple-900',
    Icon: ShieldOff,
  },
};

function formatScore(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatPhp(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function EvaluationResults({
  evaluation,
  noticesLoading,
  onApprove,
  onOverride,
  onOpenHumanReview,
  onDraftNotices,
}: EvaluationResultsProps) {
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const handleApproveClick = () => {
    setOverrideOpen(false);
    setOverrideError('');
    onApprove();
    setActionFeedback(`Shortlist approved and recorded in the session decision log for ${evaluation.rfqCode}.`);
  };

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = overrideReason.trim();
    if (!trimmed) {
      setOverrideError('Please enter a written reason before saving an override.');
      return;
    }
    setOverrideError('');
    onOverride(trimmed);
    setOverrideReason('');
    setOverrideOpen(false);
    setActionFeedback(`Override recorded with your written reason in the session decision log for ${evaluation.rfqCode}.`);
  };

  return (
    <section
      aria-labelledby="evaluation-results-heading"
      className="bg-surface border border-line rounded-xl p-6 space-y-6"
    >
      {/* Header & Required Lead Statement */}
      <div className="space-y-2 border-b border-line pb-5">
        <p className="text-xs font-semibold text-accent tracking-normal">
          {evaluation.leadStatement}
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="evaluation-results-heading"
            className="text-xl font-semibold text-ink tracking-tight"
          >
            Evaluation Summary · <span className="font-mono">{evaluation.rfqCode}</span>
          </h2>
          <span className="text-xs text-ink-muted font-mono">
            Fixed policy weights: 35 / 30 / 15 / 10 / 10
          </span>
        </div>
        <p className="text-sm leading-relaxed text-ink-secondary max-w-[75ch]">
          {evaluation.summary}
        </p>
      </div>

      {/* Score Table */}
      <div className="space-y-2.5">
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="bg-surface-muted text-xs font-semibold text-ink-secondary border-b border-line">
              <tr>
                <th scope="col" className="py-2.5 px-3">Supplier</th>
                <th scope="col" className="py-2.5 px-3 text-right">Unit price</th>
                <th scope="col" className="py-2.5 px-3 text-right">Qty</th>
                <th scope="col" className="py-2.5 px-3">Lead time</th>
                <th scope="col" className="py-2.5 px-3">Status</th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Price<br /><span className="font-normal text-ink-muted">35%</span></th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Spec<br /><span className="font-normal text-ink-muted">30%</span></th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Lead<br /><span className="font-normal text-ink-muted">15%</span></th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Policy<br /><span className="font-normal text-ink-muted">10%</span></th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Perf.<br /><span className="font-normal text-ink-muted">10%</span></th>
                <th scope="col" className="py-2.5 px-3 text-right">Total</th>
                <th scope="col" className="py-2.5 px-3 text-right">Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {evaluation.suppliers.map((s) => {
                const isNotEligible = s.status === 'Not eligible';
                const isTopRank = !isNotEligible && s.rank === 1;
                return (
                  <tr
                    key={s.supplierCode}
                    className={
                      isNotEligible
                        ? 'bg-red-50/40 text-ink-secondary'
                        : isTopRank
                        ? 'bg-accent-soft/45'
                        : 'hover:bg-canvas/60'
                    }
                  >
                    <th scope="row" className="py-3 px-3 font-semibold text-ink whitespace-nowrap">
                      {s.supplierCode}
                    </th>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="font-medium text-ink">{formatPhp(s.unitPrice)}</div>
                      {s.unitPriceCalculation && (
                        <div className="text-[11px] text-ink-muted">
                          {s.unitPriceCalculation}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {s.quantityOffered ?? '—'}
                    </td>
                    <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                      {s.leadTimeText || (s.leadTimeDays !== null ? `${s.leadTimeDays} days` : '—')}
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          isNotEligible
                            ? 'font-semibold text-red-700'
                            : 'font-medium text-emerald-700'
                        }
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                      {formatScore(s.scores.price)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                      {formatScore(s.scores.specCompliance)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                      {formatScore(s.scores.leadTime)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                      {formatScore(s.scores.defectPolicy)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                      {formatScore(s.scores.pastPerformance)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm font-semibold text-ink tabular-nums">
                      {s.weightedTotal !== null ? s.weightedTotal.toFixed(1) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm font-semibold text-ink tabular-nums">
                      {s.rank !== null ? `#${s.rank}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Code math double-check line */}
        <div className="flex items-start gap-2 text-xs text-ink-muted">
          <Calculator className="w-3.5 h-3.5 shrink-0 mt-0.5 text-ink-secondary" aria-hidden="true" />
          <p className="leading-snug">
            {evaluation.mathCheckSummary.correctedCount === 0 ? (
              <span>
                Math verified locally: all {evaluation.mathCheckSummary.verifiedCount} supplier entries match the fixed 35/30/15/10/10 formula and officer ratings.
              </span>
            ) : (
              <span>
                Math recalculated locally to double-check AI output ({evaluation.mathCheckSummary.correctedCount}{' '}
                {evaluation.mathCheckSummary.correctedCount === 1 ? 'entry' : 'entries'} adjusted):{' '}
                {evaluation.mathCheckSummary.notes.join(' ')}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Colored Flag Chips */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-ink">Flags & Risk Notes</h3>
        {evaluation.flags.length === 0 ? (
          <p className="text-sm text-ink-muted">No policy, specification, quantity, privacy, or instruction flags raised.</p>
        ) : (
          <div className="flex flex-wrap gap-2" role="list" aria-label="Evaluation flags">
            {evaluation.flags.map((flag: EvaluationFlag, idx: number) => {
              const meta = FLAG_META[flag.category] ?? FLAG_META.missing_info;
              const Icon = meta.Icon;
              return (
                <div
                  key={`${flag.supplierCode}-${flag.category}-${idx}`}
                  role="listitem"
                  className={`inline-flex items-start gap-2 rounded-lg border px-3 py-1.5 text-xs leading-snug max-w-full ${meta.classes}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden={true} />
                  <span>
                    <strong className="font-semibold">
                      {meta.label} · {flag.supplierCode}:
                    </strong>{' '}
                    {flag.reason}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plain-Language Explanation */}
      <div className="space-y-2 pt-2 border-t border-line">
        <h3 className="text-sm font-semibold text-ink">Plain-Language Explanation</h3>
        <p className="text-sm leading-relaxed text-ink-secondary whitespace-pre-line max-w-[78ch]">
          {evaluation.explanation}
        </p>
      </div>

      {/* Required Footer */}
      <p className="text-xs font-semibold text-ink bg-surface-muted border border-line rounded-lg px-4 py-2.5">
        {evaluation.footer}
      </p>

      {/* Action Buttons under Results */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleApproveClick}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          Approve shortlist
        </button>
        <button
          type="button"
          onClick={() => {
            setOverrideOpen((prev) => !prev);
            setOverrideError('');
          }}
          aria-expanded={overrideOpen}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-line-strong bg-surface hover:bg-surface-muted text-ink text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          Override
        </button>
        <button
          type="button"
          onClick={onOpenHumanReview}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-line-strong bg-surface hover:bg-surface-muted text-ink text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Scale className="w-4 h-4" aria-hidden="true" />
          Request Human Review
        </button>
        <button
          type="button"
          onClick={onDraftNotices}
          disabled={noticesLoading}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-lg border border-line-strong bg-surface hover:bg-surface-muted disabled:opacity-60 text-ink text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Mail className="w-4 h-4" aria-hidden="true" />
          {noticesLoading ? 'Drafting notices…' : 'Draft supplier notices'}
        </button>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
        >
          {actionFeedback}
        </div>
      )}

      {/* Override Reason Form */}
      {overrideOpen && (
        <form
          onSubmit={handleOverrideSubmit}
          className="rounded-lg border border-line-strong bg-canvas p-4 space-y-3"
          aria-label="Override shortlist form"
        >
          <div>
            <label
              htmlFor="override-reason-input"
              className="block text-sm font-medium text-ink mb-1"
            >
              Written reason for override (required)
            </label>
            <p className="text-xs text-ink-muted mb-2">
              State objective procurement grounds only. Do not include personal IDs, TINs, phone numbers, or home addresses.
            </p>
            <textarea
              id="override-reason-input"
              rows={3}
              value={overrideReason}
              onChange={(e) => {
                setOverrideReason(e.target.value);
                if (overrideError) setOverrideError('');
              }}
              placeholder="Example: Requesting updated warranty confirmation from Supplier B before proceeding with final decision."
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
            />
            {overrideError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {overrideError}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-ink hover:bg-ink/90 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Save override to log
            </button>
            <button
              type="button"
              onClick={() => {
                setOverrideOpen(false);
                setOverrideError('');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
