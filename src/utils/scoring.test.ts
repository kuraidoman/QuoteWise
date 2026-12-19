import test from 'node:test';
import assert from 'node:assert/strict';
import { pastPerformanceToScore, recalculateAndVerifyEvaluation } from './scoring';
import type { RawEvaluationResponse, SupplierInput } from '../types';

test('maps past performance officer ratings accurately', () => {
  assert.equal(pastPerformanceToScore('1'), 20);
  assert.equal(pastPerformanceToScore('2'), 40);
  assert.equal(pastPerformanceToScore('3'), 60);
  assert.equal(pastPerformanceToScore('4'), 80);
  assert.equal(pastPerformanceToScore('5'), 100);
  assert.equal(pastPerformanceToScore('no_record'), 60);
});

test('recalculates weighted totals, excludes Not eligible supplier from price/lead-time baselines and ranks', () => {
  const inputs: SupplierInput[] = [
    { code: 'Supplier A', quoteText: 'A', pastPerformance: '4' }, // 80
    { code: 'Supplier B', quoteText: 'B', pastPerformance: 'no_record' }, // 60
    { code: 'Supplier C', quoteText: 'C', pastPerformance: '5' }, // 100 (Not eligible)
  ];

  const raw: RawEvaluationResponse = {
    rfqCode: 'RFQ-001',
    summary: 'Two eligible quotes and one incompatible spec.',
    criteria: [],
    suppliers: [
      {
        supplierCode: 'Supplier A',
        totalPrice: 11500,
        unitPrice: 230,
        unitPriceCalculation: '11500 / 50 = 230',
        quantityOffered: 50,
        leadTimeDays: 3,
        leadTimeText: '3 working days',
        status: 'Eligible',
        scores: {
          price: 99, // intentionally off to verify correction
          specCompliance: 100,
          leadTime: 90,
          defectPolicy: 100,
          pastPerformance: 100, // intentionally wrong (should be officer rating 80)
        },
        weightedTotal: 99.0,
        rank: 1,
      },
      {
        supplierCode: 'Supplier B',
        totalPrice: 10750,
        unitPrice: 215,
        unitPriceCalculation: '10750 / 50 = 215',
        quantityOffered: 50,
        leadTimeDays: 5,
        leadTimeText: '5 working days',
        status: 'Eligible',
        scores: {
          price: 100,
          specCompliance: 100,
          leadTime: 60,
          defectPolicy: 50,
          pastPerformance: 60,
        },
        weightedTotal: 85.0,
        rank: 2,
      },
      {
        supplierCode: 'Supplier C',
        totalPrice: 9500,
        unitPrice: 190,
        unitPriceCalculation: '9500 / 50 = 190',
        quantityOffered: 50,
        leadTimeDays: 2,
        leadTimeText: '2 working days',
        status: 'Not eligible',
        scores: {
          price: 100,
          specCompliance: 0,
          leadTime: 100,
          defectPolicy: 100,
          pastPerformance: 100,
        },
        weightedTotal: 70.0, // must be stripped!
        rank: 3, // must be stripped!
      },
    ],
    flags: [],
    personalDataRedacted: false,
    explanation: 'Test explanation',
    footer: 'Human decision required: an officer must approve or override this shortlist.',
  };

  const result = recalculateAndVerifyEvaluation(raw, inputs, true, ['TIN']);

  const a = result.suppliers.find((s) => s.supplierCode === 'Supplier A')!;
  const b = result.suppliers.find((s) => s.supplierCode === 'Supplier B')!;
  const c = result.suppliers.find((s) => s.supplierCode === 'Supplier C')!;

  // Supplier C (unit price 190, 2 days) MUST be excluded from baselines.
  // Lowest eligible price = 215 (B). Shortest eligible lead time = 3 (A).
  assert.equal(b.scores.price, 100);
  assert.equal(a.scores.price, 93.5); // (215 / 230) * 100 = 93.478 -> 93.5
  assert.equal(a.scores.leadTime, 100);
  assert.equal(b.scores.leadTime, 60); // (3 / 5) * 100 = 60
  assert.equal(a.scores.pastPerformance, 80); // officer rating enforced

  // A total: 93.5*0.35 + 100*0.30 + 100*0.15 + 100*0.10 + 80*0.10 = 32.725 + 30 + 15 + 10 + 8 = 95.725 -> 95.7
  assert.equal(a.weightedTotal, 95.7);
  assert.equal(a.rank, 1);

  // B total: 100*0.35 + 100*0.30 + 60*0.15 + 50*0.10 + 60*0.10 = 35 + 30 + 9 + 5 + 6 = 85.0
  assert.equal(b.weightedTotal, 85);
  assert.equal(b.rank, 2);

  // C excluded
  assert.equal(c.weightedTotal, null);
  assert.equal(c.rank, null);

  // Math correction detected & personal_data flag auto-injected
  assert.equal(result.mathCheckSummary.correctedCount >= 2, true);
  assert.equal(result.flags.some((f) => f.category === 'personal_data'), true);
});

test('assigns shared competition rank on tied weighted totals', () => {
  const inputs: SupplierInput[] = [
    { code: 'Supplier A', quoteText: 'A', pastPerformance: '3' },
    { code: 'Supplier B', quoteText: 'B', pastPerformance: '3' },
  ];
  const raw: RawEvaluationResponse = {
    rfqCode: 'RFQ-004',
    summary: 'Tie test',
    criteria: [],
    suppliers: [
      {
        supplierCode: 'Supplier A',
        totalPrice: 2000,
        unitPrice: 10,
        unitPriceCalculation: '2000 / 200 = 10',
        quantityOffered: 200,
        leadTimeDays: 4,
        leadTimeText: '4 days',
        status: 'Eligible',
        scores: { price: 100, specCompliance: 100, leadTime: 100, defectPolicy: 100, pastPerformance: 60 },
        weightedTotal: 96,
        rank: 1,
      },
      {
        supplierCode: 'Supplier B',
        totalPrice: 2000,
        unitPrice: 10,
        unitPriceCalculation: '2000 / 200 = 10',
        quantityOffered: 200,
        leadTimeDays: 4,
        leadTimeText: '4 days',
        status: 'Eligible',
        scores: { price: 100, specCompliance: 100, leadTime: 100, defectPolicy: 100, pastPerformance: 60 },
        weightedTotal: 96,
        rank: 2,
      },
    ],
    flags: [],
    personalDataRedacted: false,
    explanation: 'Exact tie.',
    footer: 'Human decision required: an officer must approve or override this shortlist.',
  };

  const result = recalculateAndVerifyEvaluation(raw, inputs, false);
  assert.equal(result.suppliers[0].rank, 1);
  assert.equal(result.suppliers[1].rank, 1);
});

test('handles missing price and lead time safely without NaN', () => {
  const inputs: SupplierInput[] = [
    { code: 'Supplier A', quoteText: 'A', pastPerformance: 'no_record' },
  ];
  const raw: RawEvaluationResponse = {
    rfqCode: 'RFQ-005',
    summary: 'Missing numeric values',
    criteria: [],
    suppliers: [
      {
        supplierCode: 'Supplier A',
        totalPrice: null,
        unitPrice: null,
        unitPriceCalculation: 'Not stated',
        quantityOffered: 100,
        leadTimeDays: null,
        leadTimeText: 'Not stated',
        status: 'Eligible',
        scores: { price: null, specCompliance: 70, leadTime: null, defectPolicy: 0, pastPerformance: 60 },
        weightedTotal: null,
        rank: null,
      },
    ],
    flags: [],
    personalDataRedacted: false,
    explanation: 'Missing price and lead time.',
    footer: 'Human decision required: an officer must approve or override this shortlist.',
  };

  const result = recalculateAndVerifyEvaluation(raw, inputs, false);
  const a = result.suppliers[0];
  assert.equal(Number.isNaN(a.weightedTotal), false);
  assert.equal(a.scores.price, 0);
  assert.equal(a.scores.leadTime, 0);
  // 0*0.35 + 70*0.30 + 0*0.15 + 0*0.10 + 60*0.10 = 27.0
  assert.equal(a.weightedTotal, 27);
  assert.equal(a.rank, 1);
});
