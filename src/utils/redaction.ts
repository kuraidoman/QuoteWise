import type { RedactionCounts, RedactionResult } from '../types.ts';

const REDACTION_TOKEN = '[REDACTED]';

// Email addresses: standard RFC-practical pattern
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Philippine TIN: 9-digit (NNN-NNN-NNN) or 12-digit (NNN-NNN-NNN-NNN or NNN-NNN-NNN-NNNNN)
// Also catches labeled TINs even without dashes: "TIN: 123456789000" or "TIN 123 456 789"
const LABELED_TIN_REGEX =
  /\b(TIN(?:\s*(?:No\.?|Number|#))?[\s:=-]*)\d{3}[\s-]?\d{3}[\s-]?\d{3}(?:[\s-]?\d{3,5})?\b/gi;
const HYPHENATED_TIN_REGEX = /\b\d{3}-\d{3}-\d{3}(?:-\d{3,5})?\b/g;

// Phone numbers (Philippine mobile/landline + general international with +country code)
// Carefully avoids prices (₱14,500.00), dates (2026-12-19), quantities (500), and model codes (L3210, 003).
const INTL_PHONE_REGEX =
  /(?<!\w)\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g;
const PH_MOBILE_REGEX =
  /(?<!\d)09\d{2}[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;
const PH_LANDLINE_REGEX =
  /(?<!\w)\(?0[2-8]\d{0,2}\)?[\s.-]\d{3,4}[\s.-]?\d{4}(?!\d)/g;
const LABELED_PHONE_REGEX =
  /\b((?:tel(?:ephone)?|phone|mobile|cell|contact|call|viber|whatsapp)(?:\s*(?:no\.?|number|#))?[\s:=-]*)(?:\+?\d[\d\s().-]{6,16}\d)\b/gi;

export function redactPersonalData(input: string): RedactionResult {
  if (!input) {
    return {
      redactedText: '',
      counts: { tin: 0, phone: 0, email: 0 },
      total: 0,
      types: [],
    };
  }

  let text = input;
  const counts: RedactionCounts = { tin: 0, phone: 0, email: 0 };

  // 1. Emails first
  text = text.replace(EMAIL_REGEX, () => {
    counts.email += 1;
    return REDACTION_TOKEN;
  });

  // 2. Labeled TINs (preserve the "TIN: " label, redact the digits)
  text = text.replace(LABELED_TIN_REGEX, (_match, prefix: string) => {
    counts.tin += 1;
    return `${prefix}${REDACTION_TOKEN}`;
  });

  // 3. Standalone hyphenated TINs (NNN-NNN-NNN or NNN-NNN-NNN-NNN)
  text = text.replace(HYPHENATED_TIN_REGEX, () => {
    counts.tin += 1;
    return REDACTION_TOKEN;
  });

  // 4. Labeled phone/contact numbers (preserve prefix label, redact number)
  text = text.replace(LABELED_PHONE_REGEX, (_match, prefix: string) => {
    counts.phone += 1;
    return `${prefix}${REDACTION_TOKEN}`;
  });

  // 5. International phone numbers (e.g. +63 917 555 0199)
  text = text.replace(INTL_PHONE_REGEX, () => {
    counts.phone += 1;
    return REDACTION_TOKEN;
  });

  // 6. Philippine mobile numbers (e.g. 0917-555-0199, 09175550199)
  text = text.replace(PH_MOBILE_REGEX, () => {
    counts.phone += 1;
    return REDACTION_TOKEN;
  });

  // 7. Philippine landlines with area code (e.g. (02) 8555-1234, 02-8555-1234)
  text = text.replace(PH_LANDLINE_REGEX, () => {
    counts.phone += 1;
    return REDACTION_TOKEN;
  });

  const types: Array<'TIN' | 'phone number' | 'email address'> = [];
  if (counts.tin > 0) types.push('TIN');
  if (counts.phone > 0) types.push('phone number');
  if (counts.email > 0) types.push('email address');

  const total = counts.tin + counts.phone + counts.email;
  return { redactedText: text, counts, total, types };
}

export function combineRedactionResults(results: RedactionResult[]): RedactionResult {
  const counts: RedactionCounts = { tin: 0, phone: 0, email: 0 };
  for (const r of results) {
    counts.tin += r.counts.tin;
    counts.phone += r.counts.phone;
    counts.email += r.counts.email;
  }
  const types: Array<'TIN' | 'phone number' | 'email address'> = [];
  if (counts.tin > 0) types.push('TIN');
  if (counts.phone > 0) types.push('phone number');
  if (counts.email > 0) types.push('email address');
  return {
    redactedText: '',
    counts,
    total: counts.tin + counts.phone + counts.email,
    types,
  };
}
