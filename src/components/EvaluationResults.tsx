import { Calculator, CheckCircle2, Mail, Scale, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { EvaluationFlag, EvaluationResult, FlagCategory } from '../types';

interface EvaluationResultsProps {
  evaluation: EvaluationResult;
  rfqShortTitle: string;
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
    boxClasses: string;
    tagColor: string;
  }
> = {
  incompatible_spec: {
    label: 'Incompatible spec',
    boxClasses: 'border-cmyk-m bg-cmyk-m/12 text-[#FFD6EC]',
    tagColor: 'text-[#FF4DA6]',
  },
  missing_info: {
    label: 'Missing info',
    boxClasses: 'border-cmyk-y bg-cmyk-y/12 text-[#FFF7CC]',
    tagColor: 'text-cmyk-y',
  },
  partial_quantity: {
    label: 'Partial quantity',
    boxClasses: 'border-[#F97316] bg-[#F97316]/12 text-[#FFEDD5]',
    tagColor: 'text-[#FB923C]',
  },
  moq_above_requested: {
    label: 'MOQ above requested',
    boxClasses: 'border-[#F97316] bg-[#F97316]/12 text-[#FFEDD5]',
    tagColor: 'text-[#FB923C]',
  },
  personal_data: {
    label: 'Personal data',
    boxClasses: 'border-cmyk-c bg-cmyk-c/12 text-[#D8F3FF]',
    tagColor: 'text-[#38C4F5]',
  },
  quote_instruction: {
    label: 'Quote instruction',
    boxClasses: 'border-white/30 bg-white/8 text-neutral-200',
    tagColor: 'text-neutral-300',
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
  rfqShortTitle,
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
    setActionFeedback(
      `Shortlist approved and recorded in the session decision log for ${evaluation.rfqCode}.`
    );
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
    setActionFeedback(
      `Override recorded with your written reason in the session decision log for ${evaluation.rfqCode}.`
    );
  };

  return (
    <section
      aria-labelledby="evaluation-results-heading"
      className="bg-ink text-white border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6"
    >
      {/* Top Result Label & Lead Statement */}
      <div className="space-y-2 border-b border-white/10 pb-5">
        <p
          id="evaluation-results-heading"
          className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cmyk-y"
        >
          RESULT · {evaluation.rfqCode} · {rfqShortTitle.toUpperCase()}
        </p>
        <p className="text-sm text-neutral-400">
          {evaluation.leadStatement}
        </p>
        <p className="text-sm sm:text-[15px] leading-relaxed text-neutral-100 max-w-[78ch] pt-1">
          {evaluation.summary}
        </p>
      </div>

      {/* Score Table */}
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02]">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="border-b border-white/15 bg-white/[0.03] font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              <tr>
                <th scope="col" className="py-3 px-4 font-semibold">Supplier</th>
                <th scope="col" className="py-3 px-3 text-right font-semibold">Unit Price</th>
                <th scope="col" className="py-3 px-3 text-right font-semibold">Qty</th>
                <th scope="col" className="py-3 px-3 font-semibold">Lead Time</th>
                <th scope="col" className="py-3 px-3 font-semibold">Status</th>
                <th scope="col" className="py-3 px-2.5 text-right font-semibold">
                  Price<br />
                  <span className="font-normal text-neutral-500">35%</span>
                </th>
                <th scope="col" className="py-3 px-2.5 text-right font-semibold">
                  Spec<br />
                  <span className="font-normal text-neutral-500">30%</span>
                </th>
                <th scope="col" className="py-3 px-2.5 text-right font-semibold">
                  Lead<br />
                  <span className="font-normal text-neutral-500">15%</span>
                </th>
                <th scope="col" className="py-3 px-2.5 text-right font-semibold">
                  Policy<br />
                  <span className="font-normal text-neutral-500">10%</span>
                </th>
                <th scope="col" className="py-3 px-2.5 text-right font-semibold">
                  Perf.<br />
                  <span className="font-normal text-neutral-500">10%</span>
                </th>
                <th scope="col" className="py-3 px-3 text-right font-semibold">Total</th>
                <th scope="col" className="py-3 px-4 text-right font-semibold">Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {evaluation.suppliers.map((s) => {
                const isNotEligible = s.status === 'Not eligible';
                return (
                  <tr
                    key={s.supplierCode}
                    className={
                      isNotEligible
                        ? 'bg-cmyk-m/[0.06] text-neutral-300'
                        : 'text-white hover:bg-white/[0.03] transition-colors'
                    }
                  >
                    <th scope="row" className="py-3.5 px-4 font-display font-bold text-white whitespace-nowrap">
                      {s.supplierCode}
                    </th>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="font-medium text-white">{formatPhp(s.unitPrice)}</div>
                      {s.unitPriceCalculation && (
                        <div className="text-[11px] text-neutral-400">
                          {s.unitPriceCalculation}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-neutral-200 whitespace-nowrap">
                      {s.quantityOffered ?? '—'}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-neutral-300 whitespace-nowrap">
                      {s.leadTimeText || (s.leadTimeDays !== null ? `${s.leadTimeDays} days` : '—')}
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          isNotEligible
                            ? 'font-semibold text-[#FF4DA6]'
                            : 'font-semibold text-[#38C4F5]'
                        }
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono text-xs tabular-nums text-neutral-200">
                      {formatScore(s.scores.price)}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono text-xs tabular-nums text-neutral-200">
                      {formatScore(s.scores.specCompliance)}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono text-xs tabular-nums text-neutral-200">
                      {formatScore(s.scores.leadTime)}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono text-xs tabular-nums text-neutral-200">
                      {formatScore(s.scores.defectPolicy)}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono text-xs tabular-nums text-neutral-200">
                      {formatScore(s.scores.pastPerformance)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-sm font-bold text-white tabular-nums">
                      {s.weightedTotal !== null ? s.weightedTotal.toFixed(1) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-sm font-bold text-white tabular-nums">
                      {s.rank !== null ? String(s.rank) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Code math double-check line */}
        <div className="flex items-start gap-2 text-xs text-neutral-400">
          <Calculator className="w-3.5 h-3.5 shrink-0 mt-0.5 text-neutral-400" aria-hidden="true" />
          <p className="leading-snug font-mono text-[11px]">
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

      {/* Flags */}
      <div className="space-y-2.5">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] font-semibold text-neutral-400">
          Flags & Risk Notes
        </h3>
        {evaluation.flags.length === 0 ? (
          <p className="text-sm text-neutral-400">
            No policy, specification, quantity, privacy, or instruction flags raised.
          </p>
        ) : (
          <div className="flex flex-col gap-2" role="list" aria-label="Evaluation flags">
            {evaluation.flags.map((flag: EvaluationFlag, idx: number) => {
              const meta = FLAG_META[flag.category] ?? FLAG_META.missing_info;
              return (
                <div
                  key={`${flag.supplierCode}-${flag.category}-${idx}`}
                  role="listitem"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${meta.boxClasses}`}
                >
                  <span
                    className={`font-mono font-bold uppercase tracking-wider mr-2 ${meta.tagColor}`}
                  >
                    FLAG
                  </span>
                  <span className="font-semibold text-white">
                    {meta.label} · {flag.supplierCode}:
                  </span>{' '}
                  {flag.reason}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Required Footer in bold yellow right under flags */}
      <p className="text-sm font-bold text-cmyk-y leading-snug">
        {evaluation.footer}
      </p>

      {/* Plain-Language Explanation */}
      <div className="space-y-2 pt-4 border-t border-white/10">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] font-semibold text-neutral-400">
          Analyst Explanation
        </h3>
        <p className="text-sm leading-relaxed text-neutral-300 whitespace-pre-line max-w-[78ch]">
          {evaluation.explanation}
        </p>
      </div>

      {/* Decision Pill Buttons inside the bottom of the dark card */}
      <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={handleApproveClick}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-cmyk-c hover:bg-[#1FB6ED] text-ink text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cmyk-c"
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
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full border border-white/70 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          Override + reason
        </button>
        <button
          type="button"
          onClick={onOpenHumanReview}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full border border-white/70 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Scale className="w-4 h-4" aria-hidden="true" />
          Request human review
        </button>
        <button
          type="button"
          onClick={onDraftNotices}
          disabled={noticesLoading}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full border border-white/30 hover:border-white/70 hover:bg-white/10 disabled:opacity-60 text-neutral-200 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Mail className="w-4 h-4" aria-hidden="true" />
          {noticesLoading ? 'Drafting notices…' : 'Draft supplier notices'}
        </button>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className="rounded-xl border border-cmyk-c/60 bg-cmyk-c/15 px-4 py-2.5 text-xs font-medium text-[#D8F3FF]"
        >
          {actionFeedback}
        </div>
      )}

      {/* Override Reason Form inside dark card */}
      {overrideOpen && (
        <form
          onSubmit={handleOverrideSubmit}
          className="rounded-xl border border-white/20 bg-white/[0.04] p-5 space-y-3"
          aria-label="Override shortlist form"
        >
          <div>
            <label
              htmlFor="override-reason-input"
              className="block font-mono text-[11px] uppercase tracking-wider font-semibold text-cmyk-y mb-1"
            >
              Written reason for override (required)
            </label>
            <p className="text-xs text-neutral-400 mb-2">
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
              className="w-full rounded-xl border border-white/25 bg-[#0A0C0F] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-cmyk-c focus:outline-none focus-visible:ring-2 focus-visible:ring-cmyk-c/30"
            />
            {overrideError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#FF6BB5]">
                {overrideError}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              className="min-h-[40px] px-5 py-1.5 rounded-full bg-cmyk-c hover:bg-[#1FB6ED] text-ink text-xs font-semibold transition-colors cursor-pointer"
            >
              Save override to log
            </button>
            <button
              type="button"
              onClick={() => {
                setOverrideOpen(false);
                setOverrideError('');
              }}
              className="min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
