import test from 'node:test';
import assert from 'node:assert/strict';
import { redactPersonalData } from './redaction';

test('redacts Philippine 12-digit and 9-digit TINs', () => {
  const input = 'TIN: 123-456-789-000 and backup 987-654-321.';
  const result = redactPersonalData(input);
  assert.equal(result.counts.tin, 2);
  assert.equal(result.redactedText.includes('123-456-789-000'), false);
  assert.equal(result.redactedText.includes('987-654-321'), false);
  assert.equal(result.redactedText.includes('[REDACTED]'), true);
  assert.deepEqual(result.types, ['TIN']);
});

test('redacts PH mobile numbers, international +63, and landlines', () => {
  const input = 'Call 0917-555-0199, +63 918 555 0142, or (02) 8555-1234.';
  const result = redactPersonalData(input);
  assert.equal(result.counts.phone, 3);
  assert.equal(result.redactedText.includes('0917-555-0199'), false);
  assert.equal(result.redactedText.includes('+63 918 555 0142'), false);
  assert.equal(result.redactedText.includes('8555-1234'), false);
  assert.deepEqual(result.types, ['phone number']);
});

test('redacts email addresses', () => {
  const input = 'Send PO to billing@vendor.example for processing.';
  const result = redactPersonalData(input);
  assert.equal(result.counts.email, 1);
  assert.equal(result.redactedText.includes('billing@vendor.example'), false);
  assert.equal(result.redactedText, 'Send PO to [REDACTED] for processing.');
  assert.deepEqual(result.types, ['email address']);
});

test('does not false-positive on prices, quantities, dates, RFQ codes, or printer models', () => {
  const input =
    'RFQ-002: 5 CMYK ink sets (20 bottles) for Epson L3210 (003 series). Total PHP 14,500.00. Delivery 5 working days. Valid until 2026-12-31. 500 sheets/ream.';
  const result = redactPersonalData(input);
  assert.equal(result.total, 0);
  assert.equal(result.redactedText, input);
});

test('handles combined TIN, phone, and email in one quote', () => {
  const input = 'Contact: ana@print.example | 09175551234 | TIN 234-567-890-001';
  const result = redactPersonalData(input);
  assert.equal(result.counts.email, 1);
  assert.equal(result.counts.phone, 1);
  assert.equal(result.counts.tin, 1);
  assert.equal(result.total, 3);
  assert.deepEqual(result.types, ['TIN', 'phone number', 'email address']);
});
