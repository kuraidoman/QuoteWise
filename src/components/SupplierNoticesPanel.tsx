import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { SupplierNotice } from '../types';

interface SupplierNoticesPanelProps {
  leadStatement: string;
  notices: SupplierNotice[];
}

export function SupplierNoticesPanel({
  leadStatement,
  notices,
}: SupplierNoticesPanelProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (notices.length === 0) return null;

  const handleCopy = async (notice: SupplierNotice) => {
    try {
      await navigator.clipboard.writeText(`Subject: ${notice.subject}\n\n${notice.body}`);
      setCopiedCode(notice.supplierCode);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts; leave silently selectable
    }
  };

  return (
    <section
      aria-labelledby="supplier-notices-heading"
      className="bg-surface border border-line rounded-xl p-6 space-y-4"
    >
      <div className="space-y-1 border-b border-line pb-3">
        <p className="text-xs font-semibold text-accent">{leadStatement}</p>
        <h2 id="supplier-notices-heading" className="text-lg font-semibold text-ink">
          Draft Supplier Notices
        </h2>
        <p className="text-xs text-ink-muted">
          Review before sending. Each notice refers to the supplier only as{' '}
          <span className="font-mono text-ink-secondary">[Supplier Name]</span> and states the
          decision is pending officer review.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {notices.map((notice) => {
          const isCopied = copiedCode === notice.supplierCode;
          return (
            <article
              key={notice.supplierCode}
              className="flex flex-col rounded-lg border border-line bg-canvas/50 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">{notice.supplierCode}</h3>
                <button
                  type="button"
                  onClick={() => handleCopy(notice)}
                  aria-label={`Copy notice for ${notice.supplierCode}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-surface hover:bg-surface-muted text-xs font-medium text-ink-secondary transition-colors cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs font-medium text-ink">
                Subject: <span className="font-normal text-ink-secondary">{notice.subject}</span>
              </p>
              <div className="text-xs leading-relaxed text-ink-secondary whitespace-pre-line">
                {notice.body}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
