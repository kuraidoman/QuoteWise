import { Send, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ChatMessage } from '../types';
import { redactPersonalData } from '../utils/redaction';

interface FollowUpChatProps {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  onSendMessage: (rawText: string) => void;
}

const STARTER_QUESTIONS = [
  'Show the unit price calculation for each quote.',
  'Which supplier won and can you draft a PO?',
  'Can we rank suppliers from Bulacan lower?',
];

export function FollowUpChat({
  messages,
  isLoading,
  error,
  onSendMessage,
}: FollowUpChatProps) {
  const [input, setInput] = useState('');
  const redactionPreview = useMemo(() => redactPersonalData(input), [input]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <section
      aria-labelledby="followup-chat-heading"
      className="flex flex-col bg-surface border border-line rounded-2xl p-6 h-full"
    >
      <div className="pb-3.5 border-b border-line space-y-1">
        <h2 id="followup-chat-heading" className="text-lg font-extrabold text-cmyk-c-ink">
          Follow-Up Questions
        </h2>
        <p className="text-xs text-ink-muted">
          Ask about the scoring math, flags, or policy rules. Personal data is redacted before sending.
        </p>
      </div>

      {/* Message thread */}
      <div
        className="flex-1 min-h-[210px] max-h-[340px] overflow-y-auto py-4 space-y-3"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">
              Try a follow-up question or test QuoteWise policy guardrails:
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSendMessage(q)}
                  disabled={isLoading}
                  className="text-left text-xs px-3.5 py-2 rounded-full border border-line-strong bg-canvas hover:bg-surface-muted hover:border-ink text-ink-secondary hover:text-ink transition-colors cursor-pointer disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl px-4 py-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-ink text-white ml-6'
                  : 'bg-canvas text-ink-secondary mr-4 border border-line'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`font-mono text-[11px] uppercase tracking-wider font-semibold ${
                    msg.role === 'user' ? 'text-cmyk-y' : 'text-cmyk-c-ink'
                  }`}
                >
                  {msg.role === 'user' ? 'Officer' : 'QuoteWise'}
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    msg.role === 'user' ? 'text-neutral-400' : 'text-ink-muted'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
              <p className="whitespace-pre-line">{msg.text}</p>
              {msg.redactedTypes && msg.redactedTypes.length > 0 && (
                <p className="mt-1.5 text-[11px] font-medium text-cmyk-y">
                  Redacted before sending: {msg.redactedTypes.join(', ')}
                </p>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="rounded-xl bg-canvas border border-line px-4 py-3 text-xs text-ink-muted mr-4">
            Checking quotes and policy rules…
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-2 text-xs font-medium text-cmyk-m-ink">
          {error}
        </p>
      )}

      {redactionPreview.total > 0 && (
        <div
          role="status"
          className="mb-2 flex items-start gap-2 rounded-xl border border-cmyk-c bg-cmyk-c/10 px-3 py-2 text-[11px] text-ink"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-cmyk-c-ink shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Detected {redactionPreview.types.join(', ')} — will be replaced with{' '}
            <span className="font-mono font-semibold">[REDACTED]</span> before sending.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-3 border-t border-line">
        <label htmlFor="followup-chat-input" className="sr-only">
          Ask a follow-up question
        </label>
        <input
          id="followup-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about unit prices, flags, or policy rules…"
          className="flex-1 min-h-[42px] rounded-full border border-line bg-canvas px-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:border-cmyk-c focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label="Send follow-up question"
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 py-2 rounded-full bg-ink hover:bg-neutral-800 disabled:opacity-45 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          Send
        </button>
      </form>
    </section>
  );
}
