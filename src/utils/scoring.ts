import {
  CRITERIA_WEIGHTS,
  REQUIRED_FOOTER_STATEMENT,
  REQUIRED_LEAD_STATEMENT,
} from '../data/rfqs.ts';
import type {
  EvaluationFlag,
  EvaluationResult,
  PastPerformanceRating,
  RawEvaluationResponse,
  RawSupplierEvaluation,
  SupplierInput,
  VerifiedSupplierEvaluation,
} from '../types.ts';

export function pastPerformanceToScore(rating: PastPerformanceRating): number {
  switch (rating) {
    case '1':
      return 20;
    case '2':
      return 40;
    case '3':
      return 60;
    case '4':
      return 80;
    case '5':
      return 100;
    case 'no_record':
    default:
      return 60;
  }
}

export function roundOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function roundTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatPhp(amount: number): string {
  return `PHP ${amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function normalizeUnitPrice(entry: RawSupplierEvaluation): {
  unitPrice: number | null;
  calculation: string;
} {
  const { totalPrice, quantityOffered, unitPrice } = entry;

  if (
    typeof totalPrice === 'number' &&
    Number.isFinite(totalPrice) &&
    totalPrice > 0 &&
    typeof quantityOffered === 'number' &&
    Number.isFinite(quantityOffered) &&
    quantityOffered > 0
  ) {
    const computed = totalPrice / quantityOffered;
    const rounded = roundTwoDecimals(computed);
    return {
      unitPrice: rounded,
      calculation: `${formatPhp(totalPrice)} / ${quantityOffered} = ${formatPhp(rounded)}`,
    };
  }

  if (typeof unitPrice === 'number' && Number.isFinite(unitPrice) && unitPrice > 0) {
    const rounded = roundTwoDecimals(unitPrice);
    return {
      unitPrice: rounded,
      calculation: entry.unitPriceCalculation || `${formatPhp(rounded)} per unit (stated)`,
    };
  }

  return {
    unitPrice: null,
    calculation: entry.unitPriceCalculation || 'Unit price unavailable',
  };
}

function clampScore(value: number | null, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, roundOneDecimal(value)));
}

export function recalculateAndVerifyEvaluation(
  raw: RawEvaluationResponse,
  supplierInputs: SupplierInput[],
  personalDataRedacted: boolean,
  redactedTypes: Array<'TIN' | 'phone number' | 'email address'> = []
): EvaluationResult {
  const inputMap = new Map(supplierInputs.map((s) => [s.code, s]));

  // Ensure every submitted supplier code appears once in canonical order
  const rawByCode = new Map(raw.suppliers.map((s) => [s.supplierCode, s]));
  const orderedEntries: RawSupplierEvaluation[] = supplierInputs.map((inp) => {
    const found = rawByCode.get(inp.code);
    if (found) return found;
    return {
      supplierCode: inp.code,
      totalPrice: null,
      unitPrice: null,
      unitPriceCalculation: 'Missing from evaluation output',
      quantityOffered: null,
      leadTimeDays: null,
      leadTimeText: 'Not stated',
      status: 'Eligible',
      scores: {
        price: null,
        specCompliance: 70,
        leadTime: null,
        defectPolicy: 0,
        pastPerformance: pastPerformanceToScore(inp.pastPerformance),
      },
      weightedTotal: null,
      rank: null,
    };
  });

  // Step 1: normalize unit prices for all suppliers
  const normalized = orderedEntries.map((entry) => {
    const { unitPrice, calculation } = normalizeUnitPrice(entry);
    return { entry, unitPrice, calculation };
  });

  // Step 2: baselines from ELIGIBLE suppliers ONLY
  const eligibleUnitPrices = normalized
    .filter((item) => item.entry.status === 'Eligible' && item.unitPrice !== null && item.unitPrice > 0)
    .map((item) => item.unitPrice as number);
  const lowestUnitPrice = eligibleUnitPrices.length > 0 ? Math.min(...eligibleUnitPrices) : null;

  const eligibleLeadTimes = normalized
    .filter(
      (item) =>
        item.entry.status === 'Eligible' &&
        typeof item.entry.leadTimeDays === 'number' &&
        Number.isFinite(item.entry.leadTimeDays) &&
        item.entry.leadTimeDays > 0
    )
    .map((item) => item.entry.leadTimeDays as number);
  const shortestLeadTime = eligibleLeadTimes.length > 0 ? Math.min(...eligibleLeadTimes) : null;

  let correctedCount = 0;
  const globalNotes: string[] = [];

  // Step 3: compute verified scores and weighted totals
  const verified: VerifiedSupplierEvaluation[] = normalized.map(
    ({ entry, unitPrice, calculation }) => {
      const input = inputMap.get(entry.supplierCode);
      const pastPerfScore = pastPerformanceToScore(input?.pastPerformance ?? 'no_record');
      const mathNotes: string[] = [];
      let mathCorrected = false;

      if (entry.status === 'Not eligible') {
        const aiTotal = entry.weightedTotal;
        if (aiTotal !== null || entry.rank !== null) {
          mathCorrected = true;
          correctedCount += 1;
          mathNotes.push('Removed total and rank because supplier is Not eligible.');
          globalNotes.push(`${entry.supplierCode}: removed total/rank (Not eligible per policy).`);
        }

        return {
          ...entry,
          unitPrice,
          unitPriceCalculation: calculation,
          aiWeightedTotal: aiTotal,
          scores: {
            price: null,
            specCompliance: null,
            leadTime: null,
            defectPolicy: entry.scores.defectPolicy !== null ? clampScore(entry.scores.defectPolicy) : null,
            pastPerformance: pastPerfScore,
          },
          weightedTotal: null,
          rank: null,
          mathCorrected,
          mathNotes,
        };
      }

      // Eligible supplier scoring
      const priceScore =
        lowestUnitPrice !== null && unitPrice !== null && unitPrice > 0
          ? roundOneDecimal((lowestUnitPrice / unitPrice) * 100)
          : 0;

      const leadTimeScore =
        shortestLeadTime !== null &&
        typeof entry.leadTimeDays === 'number' &&
        entry.leadTimeDays > 0
          ? roundOneDecimal((shortestLeadTime / entry.leadTimeDays) * 100)
          : 0;

      // Spec compliance policy: 100 (all specs met) or 70 (minor detail missing/unclear)
      const rawSpec = entry.scores.specCompliance;
      let specScore: number;
      if (rawSpec !== null && rawSpec >= 85) {
        specScore = 100;
      } else {
        specScore = 70;
      }

      // Defect/return policy: 100 (clear written), 50 (vague), 0 (missing)
      const rawPolicy = entry.scores.defectPolicy;
      let policyScore: number;
      if (rawPolicy !== null && rawPolicy >= 75) {
        policyScore = 100;
      } else if (rawPolicy !== null && rawPolicy >= 25) {
        policyScore = 50;
      } else {
        policyScore = 0;
      }

      // Check individual score discrepancies against AI output
      if (entry.scores.price !== null && Math.abs(entry.scores.price - priceScore) >= 0.5) {
        mathNotes.push(`Price score adjusted from ${entry.scores.price} to ${priceScore}.`);
      }
      if (entry.scores.leadTime !== null && Math.abs(entry.scores.leadTime - leadTimeScore) >= 0.5) {
        mathNotes.push(`Lead time score adjusted from ${entry.scores.leadTime} to ${leadTimeScore}.`);
      }
      if (
        entry.scores.pastPerformance !== null &&
        Math.abs(entry.scores.pastPerformance - pastPerfScore) >= 0.5
      ) {
        mathNotes.push(
          `Past performance reset to officer rating (${pastPerfScore}).`
        );
      }

      const rawWeighted =
        priceScore * 0.35 +
        specScore * 0.3 +
        leadTimeScore * 0.15 +
        policyScore * 0.1 +
        pastPerfScore * 0.1;
      const weightedTotal = roundOneDecimal(rawWeighted);

      if (
        entry.weightedTotal === null ||
        Math.abs(entry.weightedTotal - weightedTotal) >= 0.15 ||
        mathNotes.length > 0
      ) {
        if (entry.weightedTotal !== null && Math.abs(entry.weightedTotal - weightedTotal) >= 0.15) {
          mathNotes.push(
            `Weighted total recalculated from ${entry.weightedTotal.toFixed(1)} to ${weightedTotal.toFixed(1)}.`
          );
          globalNotes.push(
            `${entry.supplierCode}: total corrected from ${entry.weightedTotal.toFixed(1)} to ${weightedTotal.toFixed(1)}.`
          );
        }
        mathCorrected = mathNotes.length > 0;
        if (mathCorrected) correctedCount += 1;
      }

      return {
        ...entry,
        unitPrice,
        unitPriceCalculation: calculation,
        aiWeightedTotal: entry.weightedTotal,
        scores: {
          price: priceScore,
          specCompliance: specScore,
          leadTime: leadTimeScore,
          defectPolicy: policyScore,
          pastPerformance: pastPerfScore,
        },
        weightedTotal,
        rank: null,
        mathCorrected,
        mathNotes,
      };
    }
  );

  // Step 4: standard competition ranking (1, 1, 3) among eligible suppliers
  const eligibleSorted = verified
    .filter((s) => s.status === 'Eligible' && s.weightedTotal !== null)
    .sort((a, b) => (b.weightedTotal as number) - (a.weightedTotal as number));

  let lastScore: number | null = null;
  let lastRank = 0;
  eligibleSorted.forEach((supplier, idx) => {
    const score = supplier.weightedTotal as number;
    if (lastScore !== null && Math.abs(score - lastScore) < 0.05) {
      supplier.rank = lastRank;
    } else {
      lastRank = idx + 1;
      supplier.rank = lastRank;
      lastScore = score;
    }
  });

  // Step 5: merge flags and ensure personal_data flag exists when redaction occurred
  const flags: EvaluationFlag[] = Array.isArray(raw.flags) ? [...raw.flags] : [];
  if (personalDataRedacted && !flags.some((f) => f.category === 'personal_data')) {
    flags.push({
      supplierCode: 'General',
      category: 'personal_data',
      reason: `Personal data (${redactedTypes.join(', ') || 'sensitive info'}) was replaced with [REDACTED] before processing.`,
    });
  }

  return {
    leadStatement: REQUIRED_LEAD_STATEMENT,
    rfqCode: raw.rfqCode,
    summary: raw.summary,
    criteria: CRITERIA_WEIGHTS,
    suppliers: verified,
    flags,
    personalDataRedacted: personalDataRedacted || raw.personalDataRedacted,
    explanation: raw.explanation,
    footer: REQUIRED_FOOTER_STATEMENT,
    mathCheckSummary: {
      verifiedCount: verified.length,
      correctedCount,
      notes: globalNotes,
    },
  };
}
