import {
  ClipboardCheck,
  FileText,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DecisionLogPanel } from './components/DecisionLogPanel';
import { EvaluationResults } from './components/EvaluationResults';
import { FollowUpChat } from './components/FollowUpChat';
import { HumanReviewModal } from './components/HumanReviewModal';
import { SupplierCard } from './components/SupplierCard';
import { SupplierNoticesPanel } from './components/SupplierNoticesPanel';
import {
  CRITERIA_WEIGHTS,
  getRfqByCode,
  PRIVACY_NOTICE,
  REDACTION_AND_FLAGS_TEST_QUOTES,
  REQUIRED_LEAD_STATEMENT,
  RFQS,
} from './data/rfqs';
import type {
  ChatMessage,
  DecisionLogEntry,
  EvaluationResult,
  PastPerformanceRating,
  SupplierCode,
  SupplierInput,
  SupplierNotice,
} from './types';
import { combineRedactionResults, redactPersonalData } from './utils/redaction';

function formatTime(): string {
  return new Date().toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildInitialSuppliers(rfqCode: string): SupplierInput[] {
  const rfq = getRfqByCode(rfqCode);
  return [
    {
      code: 'Supplier A',
      quoteText: rfq.sampleQuotes['Supplier A'].quoteText,
      pastPerformance: rfq.sampleQuotes['Supplier A'].pastPerformance,
    },
    {
      code: 'Supplier B',
      quoteText: rfq.sampleQuotes['Supplier B'].quoteText,
      pastPerformance: rfq.sampleQuotes['Supplier B'].pastPerformance,
    },
  ];
}

function buildShortlistSummary(evaluation: EvaluationResult): string {
  const ranked = [...evaluation.suppliers]
    .filter((s) => s.status === 'Eligible' && s.rank !== null)
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    .map((s) => `#${s.rank} ${s.supplierCode} (${s.weightedTotal?.toFixed(1)})`);
  const excluded = evaluation.suppliers
    .filter((s) => s.status === 'Not eligible')
    .map((s) => `${s.supplierCode} (Not eligible)`);
  const parts = [...ranked, ...excluded];
  return parts.length > 0 ? parts.join(' · ') : 'No eligible quotes ranked.';
}

export default function App() {
  const [selectedRfqCode, setSelectedRfqCode] = useState<string>(RFQS[0].code);
  const [suppliers, setSuppliers] = useState<SupplierInput[]>(() =>
    buildInitialSuppliers(RFQS[0].code)
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [redactionAlert, setRedactionAlert] = useState<{
    types: Array<'TIN' | 'phone number' | 'email address'>;
    count: number;
    context: string;
  } | null>(null);

  const [noticesLoading, setNoticesLoading] = useState(false);
  const [noticesError, setNoticesError] = useState<string | null>(null);
  const [noticesLead, setNoticesLead] = useState(REQUIRED_LEAD_STATEMENT);
  const [notices, setNotices] = useState<SupplierNotice[]>([]);

  const [decisionLog, setDecisionLog] = useState<DecisionLogEntry[]>([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const activeRfq = useMemo(() => getRfqByCode(selectedRfqCode), [selectedRfqCode]);
  const hasSupplierC = suppliers.some((s) => s.code === 'Supplier C');
  const availableSupplierCodes = useMemo(
    () => suppliers.map((s) => s.code),
    [suppliers]
  );

  const handleRfqChange = (code: string) => {
    setSelectedRfqCode(code);
    const rfq = getRfqByCode(code);
    setSuppliers((prev) =>
      prev.map((s) => ({
        code: s.code,
        quoteText: rfq.sampleQuotes[s.code].quoteText,
        pastPerformance: rfq.sampleQuotes[s.code].pastPerformance,
      }))
    );
    setEvaluation(null);
    setEvalError(null);
    setNotices([]);
    setNoticesError(null);
    setRedactionAlert(null);
    setChatMessages([]);
    setChatError(null);
  };

  const handleUpdateQuote = (code: SupplierCode, quoteText: string) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.code === code ? { ...s, quoteText } : s))
    );
  };

  const handleUpdateRating = (code: SupplierCode, pastPerformance: PastPerformanceRating) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.code === code ? { ...s, pastPerformance } : s))
    );
  };

  const handleAddSupplierC = () => {
    if (hasSupplierC) return;
    setSuppliers((prev) => [
      ...prev,
      {
        code: 'Supplier C',
        quoteText: activeRfq.sampleQuotes['Supplier C'].quoteText,
        pastPerformance: activeRfq.sampleQuotes['Supplier C'].pastPerformance,
      },
    ]);
  };

  const handleRemoveSupplierC = () => {
    setSuppliers((prev) => prev.filter((s) => s.code !== 'Supplier C'));
  };

  const handleLoadSamples = () => {
    setSuppliers((prev) =>
      prev.map((s) => ({
        code: s.code,
        quoteText: activeRfq.sampleQuotes[s.code].quoteText,
        pastPerformance: activeRfq.sampleQuotes[s.code].pastPerformance,
      }))
    );
    setEvalError(null);
    setRedactionAlert(null);
  };

  const handleLoadTestCase = () => {
    setSuppliers([
      {
        code: 'Supplier A',
        quoteText: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier A'].quoteText,
        pastPerformance: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier A'].pastPerformance,
      },
      {
        code: 'Supplier B',
        quoteText: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier B'].quoteText,
        pastPerformance: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier B'].pastPerformance,
      },
      {
        code: 'Supplier C',
        quoteText: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier C'].quoteText,
        pastPerformance: REDACTION_AND_FLAGS_TEST_QUOTES['Supplier C'].pastPerformance,
      },
    ]);
    setEvalError(null);
    setEvaluation(null);
    setNotices([]);
    setRedactionAlert(null);
  };

  const handleClearQuotes = () => {
    setSuppliers((prev) =>
      prev.map((s) => ({ ...s, quoteText: '', pastPerformance: 'no_record' }))
    );
    setEvaluation(null);
    setEvalError(null);
    setNotices([]);
    setRedactionAlert(null);
  };

  const handleEvaluate = async () => {
    const emptyCodes = suppliers.filter((s) => !s.quoteText.trim()).map((s) => s.code);
    if (emptyCodes.length > 0) {
      setEvalError(`Please paste quotation text for ${emptyCodes.join(', ')} before evaluating.`);
      return;
    }

    // Client-side PII redaction BEFORE sending anything over the network
    const redactionResults = suppliers.map((s) => redactPersonalData(s.quoteText));
    const combined = combineRedactionResults(redactionResults);

    const sanitizedSuppliers: SupplierInput[] = suppliers.map((s, idx) => ({
      code: s.code,
      quoteText: redactionResults[idx].redactedText,
      pastPerformance: s.pastPerformance,
    }));

    if (combined.total > 0) {
      setRedactionAlert({
        types: combined.types,
        count: combined.total,
        context: 'quotations',
      });
    } else {
      setRedactionAlert(null);
    }

    setIsEvaluating(true);
    setEvalError(null);
    setNotices([]);
    setNoticesError(null);

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfqCode: selectedRfqCode,
          suppliers: sanitizedSuppliers,
          clientRedacted: combined.total > 0,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not evaluate quotations.');
      }
      setEvaluation(data.evaluation);
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unexpected evaluation error.');
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleApproveShortlist = () => {
    if (!evaluation) return;
    const entry: DecisionLogEntry = {
      id: `${Date.now()}-approve`,
      timestamp: formatTime(),
      rfqCode: evaluation.rfqCode,
      action: 'Approved shortlist',
      shortlistSummary: buildShortlistSummary(evaluation),
    };
    setDecisionLog((prev) => [entry, ...prev]);
  };

  const handleOverrideShortlist = (rawReason: string) => {
    if (!evaluation) return;
    const redacted = redactPersonalData(rawReason);
    if (redacted.total > 0) {
      setRedactionAlert({
        types: redacted.types,
        count: redacted.total,
        context: 'override reason',
      });
    }
    const entry: DecisionLogEntry = {
      id: `${Date.now()}-override`,
      timestamp: formatTime(),
      rfqCode: evaluation.rfqCode,
      action: 'Overridden',
      shortlistSummary: buildShortlistSummary(evaluation),
      reason: redacted.redactedText,
    };
    setDecisionLog((prev) => [entry, ...prev]);
  };

  const handleSubmitHumanReview = (supplierCode: string, details: string) => {
    const entry: DecisionLogEntry = {
      id: `${Date.now()}-review`,
      timestamp: formatTime(),
      rfqCode: evaluation?.rfqCode ?? selectedRfqCode,
      action: 'Human review requested',
      supplierCode,
      shortlistSummary:
        'Procurement head will respond within 5 working days with review logic.',
      reason: details,
    };
    setDecisionLog((prev) => [entry, ...prev]);
  };

  const handleDraftNotices = async () => {
    if (!evaluation) return;
    setNoticesLoading(true);
    setNoticesError(null);
    try {
      const response = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluation }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not draft supplier notices.');
      }
      setNoticesLead(data.leadStatement || REQUIRED_LEAD_STATEMENT);
      setNotices(Array.isArray(data.notices) ? data.notices : []);
    } catch (err) {
      setNoticesError(err instanceof Error ? err.message : 'Unexpected notice drafting error.');
    } finally {
      setNoticesLoading(false);
    }
  };

  const handleSendChat = async (rawText: string) => {
    const msgRedaction = redactPersonalData(rawText);
    if (msgRedaction.total > 0) {
      setRedactionAlert({
        types: msgRedaction.types,
        count: msgRedaction.total,
        context: 'follow-up question',
      });
    }

    const userMsg: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      text: msgRedaction.redactedText,
      timestamp: formatTime(),
      redactedTypes: msgRedaction.types.length > 0 ? msgRedaction.types : undefined,
    };

    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);
    setChatError(null);

    const redactedQuotes = suppliers.map((s) => ({
      code: s.code,
      quoteText: redactPersonalData(s.quoteText).redactedText,
      pastPerformance: s.pastPerformance,
    }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfqCode: selectedRfqCode,
          message: msgRedaction.redactedText,
          history: chatMessages.map((m) => ({ role: m.role, text: m.text })),
          evaluation,
          quotes: redactedQuotes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not answer follow-up question.');
      }
      const assistantMsg: ChatMessage = {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        text: data.reply,
        timestamp: formatTime(),
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unexpected chat error.');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Top Bar */}
      <header className="bg-surface border-b border-line">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink whitespace-nowrap">
              QuoteWise · Ctrl + Print
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/25 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent whitespace-nowrap shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            AI-assisted · A human decides
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Privacy Notice (exact required text) */}
        <section
          aria-labelledby="privacy-notice-heading"
          className="rounded-xl border border-line bg-surface-muted/75 px-5 py-4 space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="privacy-notice-heading" className="text-xs font-semibold text-ink">
              Privacy & Human Oversight Notice
            </h2>
            <span className="text-[11px] text-ink-muted">
              Prototype · Dummy data only · Session-only (no external storage)
            </span>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">{PRIVACY_NOTICE}</p>
        </section>

        {/* RFQ Selector & Specs */}
        <section
          aria-labelledby="rfq-selector-heading"
          className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <label
                id="rfq-selector-heading"
                htmlFor="rfq-select"
                className="block text-sm font-semibold text-ink mb-1.5"
              >
                Select Request for Quotation (RFQ)
              </label>
              <select
                id="rfq-select"
                value={selectedRfqCode}
                onChange={(e) => handleRfqChange(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-sm font-medium text-ink focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 cursor-pointer"
              >
                {RFQS.map((rfq) => (
                  <option key={rfq.code} value={rfq.code}>
                    {rfq.code} — {rfq.shortTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center rounded-lg border border-line bg-canvas/60 px-4 py-3 space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2 text-xs text-ink-muted">
                <span className="font-mono font-semibold text-ink">{activeRfq.code}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Qty required: {activeRfq.quantity} {activeRfq.unit}
                </span>
              </div>
              <p className="text-sm font-medium text-ink leading-snug">{activeRfq.specs}</p>
              <p className="text-xs text-ink-secondary">{activeRfq.notes}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-ink-secondary">Policy weights:</span>
              {CRITERIA_WEIGHTS.map((c, idx) => (
                <span key={c.key} className="whitespace-nowrap">
                  {idx > 0 && (
                    <span className="mr-2 text-line-strong" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {c.label} <span className="font-mono tabular-nums text-ink">{c.weightPercent}%</span>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSamples}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-surface hover:bg-surface-muted text-xs font-medium text-ink-secondary transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Load sample quotes
              </button>
              <button
                type="button"
                onClick={handleLoadTestCase}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-surface hover:bg-surface-muted text-xs font-medium text-ink-secondary transition-colors cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                Test redaction & flags
              </button>
              <button
                type="button"
                onClick={handleClearQuotes}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
        </section>

        {/* Supplier Quote Input Cards */}
        <section aria-labelledby="suppliers-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="suppliers-heading" className="text-lg font-semibold text-ink">
                Anonymized Supplier Quotations
              </h2>
              <p className="text-xs text-ink-muted">
                Compare two or three quotes using anonymized codes only. Past-performance scores come strictly from the officer rating.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!hasSupplierC && (
                <button
                  type="button"
                  onClick={handleAddSupplierC}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-line-strong bg-surface hover:bg-surface-muted text-sm font-medium text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add Supplier C
                </button>
              )}
              <button
                type="button"
                onClick={handleEvaluate}
                disabled={isEvaluating}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                {isEvaluating ? 'Evaluating…' : 'Evaluate'}
              </button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              hasSupplierC ? 'lg:grid-cols-3' : 'md:grid-cols-2'
            }`}
          >
            {suppliers.map((s) => (
              <SupplierCard
                key={s.code}
                code={s.code}
                quoteText={s.quoteText}
                pastPerformance={s.pastPerformance}
                onQuoteChange={(val) => handleUpdateQuote(s.code, val)}
                onRatingChange={(val) => handleUpdateRating(s.code, val)}
                onRemove={s.code === 'Supplier C' ? handleRemoveSupplierC : undefined}
              />
            ))}
          </div>

          {evalError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {evalError}
            </div>
          )}

          {redactionAlert && (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Personal data redacted before sending to Gemini ({redactionAlert.count}{' '}
                  {redactionAlert.count === 1 ? 'item' : 'items'} in {redactionAlert.context})
                </p>
                <p className="text-amber-900">
                  Detected and replaced {redactionAlert.types.join(', ')} with{' '}
                  <span className="font-mono">[REDACTED]</span>. Please avoid entering IDs, TINs,
                  personal phone numbers, or home addresses.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Loading Skeleton */}
        {isEvaluating && (
          <section
            aria-label="Evaluating quotations"
            className="bg-surface border border-line rounded-xl p-6 space-y-4 animate-pulse"
          >
            <div className="h-3 w-72 bg-surface-muted rounded" />
            <div className="h-6 w-60 bg-surface-muted rounded" />
            <div className="h-4 w-full max-w-2xl bg-surface-muted rounded" />
            <div className="space-y-2 pt-2">
              <div className="h-10 w-full bg-surface-muted rounded" />
              <div className="h-12 w-full bg-canvas rounded" />
              <div className="h-12 w-full bg-canvas rounded" />
            </div>
          </section>
        )}

        {/* Evaluation Results */}
        {!isEvaluating && evaluation && (
          <EvaluationResults
            evaluation={evaluation}
            noticesLoading={noticesLoading}
            onApprove={handleApproveShortlist}
            onOverride={handleOverrideShortlist}
            onOpenHumanReview={() => setReviewModalOpen(true)}
            onDraftNotices={handleDraftNotices}
          />
        )}

        {!isEvaluating && !evaluation && (
          <section className="rounded-xl border border-dashed border-line-strong bg-surface/60 px-6 py-8 text-center space-y-1.5">
            <h2 className="text-sm font-semibold text-ink">Ready to evaluate {activeRfq.code}</h2>
            <p className="text-xs text-ink-muted max-w-lg mx-auto">
              Review or paste anonymized supplier quotations above, choose each supplier&apos;s
              past-performance rating from officer records, and click <strong className="font-medium text-ink">Evaluate</strong> to see weighted scores, flags, and explanations.
            </p>
          </section>
        )}

        {/* Draft Supplier Notices Error */}
        {noticesError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {noticesError}
          </div>
        )}

        {/* Draft Supplier Notices */}
        <SupplierNoticesPanel leadStatement={noticesLead} notices={notices} />

        {/* Follow-up Chat & Decision Log */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <FollowUpChat
            messages={chatMessages}
            isLoading={chatLoading}
            error={chatError}
            onSendMessage={handleSendChat}
          />
          <DecisionLogPanel entries={decisionLog} />
        </div>
      </main>

      <footer className="border-t border-line bg-surface mt-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>QuoteWise · Ctrl + Print · Class prototype using dummy data only</span>
          <span>
            Session-only storage · DPO:{' '}
            <span className="font-mono text-ink-secondary">dpo@ctrlprint.example</span>
          </span>
        </div>
      </footer>

      <HumanReviewModal
        isOpen={reviewModalOpen}
        rfqCode={evaluation?.rfqCode ?? selectedRfqCode}
        availableSuppliers={availableSupplierCodes}
        onClose={() => setReviewModalOpen(false)}
        onSubmitReview={handleSubmitHumanReview}
      />
    </div>
  );
}
