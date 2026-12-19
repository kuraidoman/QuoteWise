import { ShieldAlert, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import type { PastPerformanceRating, SupplierCode } from '../types';
import { redactPersonalData } from '../utils/redaction';

interface SupplierCardProps {
  code: SupplierCode;
  quoteText: string;
  pastPerformance: PastPerformanceRating;
  onQuoteChange: (value: string) => void;
  onRatingChange: (value: PastPerformanceRating) => void;
  onRemove?: () => void;
}

const RATING_OPTIONS: Array<{ value: PastPerformanceRating; label: string }> = [
  { value: 'no_record', label: 'No record (neutral 60)' },
  { value: '5', label: '5 — Excellent (100)' },
  { value: '4', label: '4 — Good (80)' },
  { value: '3', label: '3 — Satisfactory (60)' },
  { value: '2', label: '2 — Below average (40)' },
  { value: '1', label: '1 — Poor (20)' },
];

export function SupplierCard({
  code,
  quoteText,
  pastPerformance,
  onQuoteChange,
  onRatingChange,
  onRemove,
}: SupplierCardProps) {
  const redactionPreview = useMemo(() => redactPersonalData(quoteText), [quoteText]);
  const quoteId = `quote-${code.toLowerCase().replace(/\s+/g, '-')}`;
  const ratingId = `rating-${code.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <article
      className="flex flex-col bg-surface border border-line rounded-xl p-5"
      aria-labelledby={`${quoteId}-heading`}
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3
            id={`${quoteId}-heading`}
            className="text-base font-semibold text-ink whitespace-nowrap"
          >
            {code}
          </h3>
          <span className="text-xs text-ink-muted truncate">Anonymized code</span>
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${code}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Remove
          </button>
        )}
      </div>

      <div className="mt-4 flex-1 flex flex-col gap-3">
        <div>
          <label
            htmlFor={quoteId}
            className="block text-xs font-medium text-ink-secondary mb-1.5"
          >
            Quotation text
          </label>
          <textarea
            id={quoteId}
            rows={7}
            value={quoteText}
            onChange={(e) => onQuoteChange(e.target.value)}
            placeholder="Paste item specs, quantity offered, total price (PHP), delivery lead time, and defect/return policy. Do not enter IDs, TINs, phone numbers, or home addresses."
            className="w-full rounded-lg border border-line bg-canvas/50 px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus:bg-surface focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 resize-y"
          />
        </div>

        {redactionPreview.total > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug">
              Detected <strong className="font-semibold">{redactionPreview.types.join(', ')}</strong>{' '}
              ({redactionPreview.total} {redactionPreview.total === 1 ? 'item' : 'items'}). This will
              be replaced with <span className="font-mono">[REDACTED]</span> before sending.
            </p>
          </div>
        )}

        <div className="mt-auto pt-1">
          <label
            htmlFor={ratingId}
            className="block text-xs font-medium text-ink-secondary mb-1.5"
          >
            Past-performance rating (officer record)
          </label>
          <select
            id={ratingId}
            value={pastPerformance}
            onChange={(e) => onRatingChange(e.target.value as PastPerformanceRating)}
            className="w-full min-h-[42px] rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 cursor-pointer"
          >
            {RATING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}
