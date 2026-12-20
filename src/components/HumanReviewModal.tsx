import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SupplierCode } from '../types';
import { redactPersonalData } from '../utils/redaction';

interface HumanReviewModalProps {
  isOpen: boolean;
  rfqCode: string;
  availableSuppliers: SupplierCode[];
  onClose: () => void;
  onSubmitReview: (supplierCode: string, details: string) => void;
}

export function HumanReviewModal({
  isOpen,
  rfqCode,
  availableSuppliers,
  onClose,
  onSubmitReview,
}: HumanReviewModalProps) {
  const [supplierCode, setSupplierCode] = useState<string>(availableSuppliers[0] ?? 'Supplier A');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSupplierCode(availableSuppliers[0] ?? 'Supplier A');
      setDetails('');
      setError('');
      setSubmitted(false);
    }
    // Intentionally reset only when the dialog opens, not on parent re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = details.trim();
    if (!cleaned) {
      setError('Please describe the logic or score you want reviewed.');
      return;
    }
    const redacted = redactPersonalData(cleaned).redactedText;
    onSubmitReview(supplierCode, redacted);
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="human-review-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 sm:p-7 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-3.5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-cmyk-m-ink">
              HUMAN REVIEW · {rfqCode}
            </p>
            <h2 id="human-review-title" className="text-xl font-extrabold text-ink mt-0.5">
              Request human review
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close human review dialog"
            className="p-2 rounded-full text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-cmyk-c bg-cmyk-c/10 p-4 text-sm text-ink">
              <CheckCircle2 className="w-5 h-5 text-cmyk-c-ink shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Human review request recorded</p>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  The procurement head will respond within <strong>5 working days</strong> with a
                  human review and the logic behind the result for {supplierCode}. For privacy
                  concerns, contact <span className="font-mono text-ink">dpo@ctrlprint.example</span>.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-6 py-2 rounded-full bg-cmyk-c hover:bg-[#1FB6ED] text-ink text-sm font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs leading-relaxed text-ink-secondary">
              Suppliers may ask for the logic behind an evaluation result and request a human
              review. The procurement head responds within 5 working days. Do not enter IDs, TINs,
              personal phone numbers, or home addresses.
            </p>

            <div>
              <label
                htmlFor="review-supplier-select"
                className="block font-mono text-[11px] uppercase tracking-wider font-medium text-ink-muted mb-1.5"
              >
                Supplier code
              </label>
              <select
                id="review-supplier-select"
                value={supplierCode}
                onChange={(e) => setSupplierCode(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:bg-surface focus:border-cmyk-c focus:outline-none cursor-pointer"
              >
                {availableSuppliers.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
                <option value="All suppliers">All suppliers</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="review-details-input"
                className="block font-mono text-[11px] uppercase tracking-wider font-medium text-ink-muted mb-1.5"
              >
                Question or reason for review
              </label>
              <textarea
                id="review-details-input"
                rows={4}
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Example: Requesting manual review of spec compliance score or defect policy classification."
                className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:border-cmyk-c focus:outline-none"
              />
              {error && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-cmyk-m-ink">
                  {error}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-full text-sm font-medium text-ink-secondary hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-full bg-cmyk-c hover:bg-[#1FB6ED] text-ink text-sm font-semibold transition-colors cursor-pointer"
              >
                Submit review request
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
