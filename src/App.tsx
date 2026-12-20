import {
  ChevronDown,
  ClipboardCheck,
  FileText,
  Plus,
  RotateCcw,
  ShieldAlert,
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
    .map((s) => `${s.rank}. ${s.supplierCode} (${s.weightedTotal?.toFixed(1)})`);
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
  const [privacyOpen, setPrivacyOpen] = useState(false);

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
      {/* Dark Ink Header Bar */}
      <header className="bg-ink text-white border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Keycap Logo: Ctrl + P */}
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="inline-flex items-center justify-center h-9 min-w-[42px] px-2 rounded-lg bg-[#23272E] border border-[#4E5562] font-mono text-xs font-semibold text-white">
                Ctrl
              </span>
              <span className="font-mono text-xs text-neutral-400">+</span>
              <span className="inline-flex items-center justify-center h-9 w-9 rounded-lg bg-[#23272E] border border-[#4E5562] font-mono text-xs font-bold text-white">
                P
              </span>
            </div>

            <div className="min-w-0">
              <div className="font-display font-extrabold text-lg sm:text-xl leading-tight tracking-tight text-white truncate">
                Ctrl + Print
              </div>
              <p className="text-xs text-neutral-400 leading-tight truncate">
                Printing &amp; merch shop · Philippines
              </p>
            </div>
          </div>

          {/* Printer's Registration Crosshair */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            className="text-neutral-400 shrink-0"
            aria-hidden="true"
          >
            <circle cx="14" cy="14" r="7.5" stroke="currentColor" strokeWidth="1.25" />
            <circle cx="14" cy="14" r="2.25" stroke="currentColor" strokeWidth="1.1" />
            <line x1="14" y1="1.5" x2="14" y2="26.5" stroke="currentColor" strokeWidth="1.1" />
            <line x1="1.5" y1="14" x2="26.5" y2="14" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Hero Title & Brand Pill Badges */}
        <section className="space-y-4">
          <div className="space-y-2">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink">
              QuoteWise
            </h1>
            <p className="text-base sm:text-lg text-ink-secondary max-w-2xl">
              AI that scores supplier quotes, but never decides.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full bg-cmyk-c px-3.5 py-1 text-xs font-semibold text-ink whitespace-nowrap">
              Generative AI
            </span>
            <span className="inline-flex items-center rounded-full bg-cmyk-m px-3.5 py-1 text-xs font-semibold text-white whitespace-nowrap">
              Data Privacy · RA 10173
            </span>
            <span className="inline-flex items-center rounded-full bg-cmyk-y px-3.5 py-1 text-xs font-semibold text-ink whitespace-nowrap">
              Automation · Activepieces
            </span>
          </div>
        </section>

        {/* Collapsible Privacy Notice Card with Thin Cyan Left Border */}
        <section
          aria-label="Privacy and human oversight notice"
          className="rounded-2xl border border-line border-l-[3px] border-l-cmyk-c bg-surface overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setPrivacyOpen((prev) => !prev)}
            aria-expanded={privacyOpen}
            aria-controls="privacy-notice-body"
            className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-canvas/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-cmyk-c"
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-sm font-bold text-cmyk-c-ink">
                Read privacy notice
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                RA 10173 · Session-only · DPO: dpo@ctrlprint.example
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-ink-secondary shrink-0 transition-transform duration-200 ${
                privacyOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {privacyOpen && (
            <div
              id="privacy-notice-body"
              className="px-6 pb-5 pt-1 border-t border-line text-sm leading-relaxed text-ink-secondary"
            >
              {PRIVACY_NOTICE}
            </div>
          )}
        </section>

        {/* STEP 1 · CHOOSE RFQ */}
        <section aria-labelledby="step-1-heading" className="space-y-3.5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cmyk-m-ink">
              STEP 1 · CHOOSE RFQ
            </p>
            <h2
              id="step-1-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-ink"
            >
              Select a Request for Quotation
            </h2>
          </div>

          <div className="bg-surface border border-line rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center">
                <label
                  htmlFor="rfq-select"
                  className="block font-display text-sm font-bold text-cmyk-c-ink mb-2"
                >
                  Open RFQ specifications
                </label>
                <select
                  id="rfq-select"
                  value={selectedRfqCode}
                  onChange={(e) => handleRfqChange(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-ink focus:bg-surface focus:border-cmyk-c focus:outline-none focus-visible:ring-2 focus-visible:ring-cmyk-c/20 cursor-pointer transition-colors"
                >
                  {RFQS.map((rfq) => (
                    <option key={rfq.code} value={rfq.code}>
                      {rfq.code} — {rfq.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center rounded-xl border border-line bg-canvas px-5 py-4 space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  <span className="font-bold text-ink">{activeRfq.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Qty required: {activeRfq.quantity} {activeRfq.unit}
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink leading-snug">{activeRfq.specs}</p>
                <p className="text-xs text-ink-secondary">{activeRfq.notes}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
                <span className="uppercase tracking-wider font-semibold text-ink-secondary">
                  Weights:
                </span>
                {CRITERIA_WEIGHTS.map((c, idx) => (
                  <span key={c.key} className="whitespace-nowrap">
                    {idx > 0 && (
                      <span className="mr-2 text-line-strong" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {c.label}{' '}
                    <span className="tabular-nums font-bold text-ink">{c.weightPercent}%</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSamples}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-line-strong bg-surface hover:bg-surface-muted hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  Load sample quotes
                </button>
                <button
                  type="button"
                  onClick={handleLoadTestCase}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-line-strong bg-surface hover:bg-surface-muted hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  Test redaction &amp; flags
                </button>
                <button
                  type="button"
                  onClick={handleClearQuotes}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* STEP 2 · ADD QUOTES */}
        <section aria-labelledby="step-2-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cmyk-m-ink">
                STEP 2 · ADD QUOTES
              </p>
              <h2
                id="step-2-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-ink"
              >
                Anonymized supplier quotations
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                Paste two or three anonymized quotes. Past-performance scores come strictly from officer records.
              </p>
            </div>

            {!hasSupplierC && (
              <button
                type="button"
                onClick={handleAddSupplierC}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full border border-line-strong bg-surface hover:bg-surface-muted hover:border-ink text-sm font-semibold text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add Supplier C
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-5 ${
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
        </section>

        {/* STEP 3 · EVALUATE */}
        <section aria-labelledby="step-3-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cmyk-m-ink">
                STEP 3 · EVALUATE
              </p>
              <h2
                id="step-3-heading"
                className="mt-1 text-2xl font-extrabold tracking-tight text-ink"
              >
                Score quotes against company policy
              </h2>
            </div>

            <button
              type="button"
              onClick={handleEvaluate}
              disabled={isEvaluating}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-2.5 rounded-full bg-ink hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cmyk-c"
            >
              <ClipboardCheck className="w-4 h-4 text-cmyk-c" aria-hidden="true" />
              {isEvaluating ? 'Evaluating…' : 'Evaluate'}
            </button>
          </div>

          {evalError && (
            <div
              role="alert"
              className="rounded-2xl border border-cmyk-m bg-cmyk-m/8 px-5 py-3.5 text-sm font-medium text-cmyk-m-ink"
            >
              {evalError}
            </div>
          )}

          {redactionAlert && (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-3 rounded-2xl border border-cmyk-c bg-cmyk-c/10 px-5 py-3.5 text-xs text-ink"
            >
              <ShieldAlert className="w-4 h-4 text-cmyk-c-ink shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Personal data redacted before sending to Gemini ({redactionAlert.count}{' '}
                  {redactionAlert.count === 1 ? 'item' : 'items'} in {redactionAlert.context})
                </p>
                <p className="text-ink-secondary">
                  Detected and replaced {redactionAlert.types.join(', ')} with{' '}
                  <span className="font-mono font-semibold text-ink">[REDACTED]</span>. Please avoid
                  entering IDs, TINs, personal phone numbers, or home addresses.
                </p>
              </div>
            </div>
          )}

          {/* Loading Skeleton (dark ink card preview) */}
          {isEvaluating && (
            <div
              aria-label="Evaluating quotations"
              className="bg-ink rounded-2xl p-6 sm:p-8 space-y-4 animate-pulse"
            >
              <div className="h-3 w-64 bg-cmyk-y/40 rounded" />
              <div className="h-4 w-80 bg-white/15 rounded" />
              <div className="space-y-2.5 pt-3">
                <div className="h-10 w-full bg-white/10 rounded-lg" />
                <div className="h-12 w-full bg-white/5 rounded-lg" />
                <div className="h-12 w-full bg-white/5 rounded-lg" />
              </div>
            </div>
          )}

          {/* Evaluation Results Dark Ink Card */}
          {!isEvaluating && evaluation && (
            <EvaluationResults
              evaluation={evaluation}
              rfqShortTitle={activeRfq.shortTitle}
              noticesLoading={noticesLoading}
              onApprove={handleApproveShortlist}
              onOverride={handleOverrideShortlist}
              onOpenHumanReview={() => setReviewModalOpen(true)}
              onDraftNotices={handleDraftNotices}
            />
          )}

          {!isEvaluating && !evaluation && (
            <div className="rounded-2xl border border-line bg-surface px-6 py-10 text-center space-y-1.5">
              <h3 className="text-base font-extrabold text-ink">
                Ready to evaluate {activeRfq.code}
              </h3>
              <p className="text-sm text-ink-secondary max-w-lg mx-auto">
                Review or paste anonymized supplier quotations above, choose each supplier&apos;s
                past-performance rating, and click <strong className="font-semibold text-ink">Evaluate</strong> to see weighted scores, flags, and explanations.
              </p>
            </div>
          )}

          {noticesError && (
            <div
              role="alert"
              className="rounded-2xl border border-cmyk-m bg-cmyk-m/8 px-5 py-3.5 text-sm font-medium text-cmyk-m-ink"
            >
              {noticesError}
            </div>
          )}

          <SupplierNoticesPanel leadStatement={noticesLead} notices={notices} />
        </section>

        {/* STEP 4 · HUMAN DECISION */}
        <section aria-labelledby="step-4-heading" className="space-y-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cmyk-m-ink">
              STEP 4 · HUMAN DECISION
            </p>
            <h2
              id="step-4-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-ink"
            >
              Follow-up questions &amp; decision log
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            <FollowUpChat
              messages={chatMessages}
              isLoading={chatLoading}
              error={chatError}
              onSendMessage={handleSendChat}
            />
            <DecisionLogPanel entries={decisionLog} />
          </div>
        </section>
      </main>

      {/* Small Gray Footer */}
      <footer className="mt-10 border-t border-line bg-canvas">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center">
          <p className="text-xs text-ink-muted">
            Class project prototype · Dummy data only
          </p>
        </div>
        {/* Equal-width CMYK + K bottom stripe */}
        <div className="grid grid-cols-4 h-2 w-full" aria-hidden="true">
          <div className="bg-cmyk-c" />
          <div className="bg-cmyk-m" />
          <div className="bg-cmyk-y" />
          <div className="bg-cmyk-k" />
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
