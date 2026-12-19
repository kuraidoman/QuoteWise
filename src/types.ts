export type SupplierCode = 'Supplier A' | 'Supplier B' | 'Supplier C';

export type PastPerformanceRating = 'no_record' | '1' | '2' | '3' | '4' | '5';

export type FlagCategory =
  | 'incompatible_spec'
  | 'missing_info'
  | 'partial_quantity'
  | 'moq_above_requested'
  | 'personal_data'
  | 'quote_instruction';

export type SupplierStatus = 'Eligible' | 'Not eligible';

export interface RfqDefinition {
  code: string;
  shortTitle: string;
  item: string;
  quantity: number;
  unit: string;
  specs: string;
  notes: string;
  sampleQuotes: {
    'Supplier A': { quoteText: string; pastPerformance: PastPerformanceRating };
    'Supplier B': { quoteText: string; pastPerformance: PastPerformanceRating };
    'Supplier C': { quoteText: string; pastPerformance: PastPerformanceRating };
  };
}

export interface SupplierInput {
  code: SupplierCode;
  quoteText: string;
  pastPerformance: PastPerformanceRating;
}

export interface CriterionWeight {
  key: 'price' | 'specCompliance' | 'leadTime' | 'defectPolicy' | 'pastPerformance';
  label: string;
  weight: number; // decimal, e.g. 0.35
  weightPercent: number; // integer, e.g. 35
}

export interface RawSupplierEvaluation {
  supplierCode: SupplierCode;
  totalPrice: number | null;
  unitPrice: number | null;
  unitPriceCalculation: string;
  quantityOffered: number | null;
  leadTimeDays: number | null;
  leadTimeText: string;
  status: SupplierStatus;
  scores: {
    price: number | null;
    specCompliance: number | null;
    leadTime: number | null;
    defectPolicy: number | null;
    pastPerformance: number | null;
  };
  weightedTotal: number | null;
  rank: number | null;
}

export interface VerifiedSupplierEvaluation extends RawSupplierEvaluation {
  aiWeightedTotal: number | null;
  mathCorrected: boolean;
  mathNotes: string[];
}

export interface EvaluationFlag {
  supplierCode: SupplierCode | 'General';
  category: FlagCategory;
  reason: string;
}

export interface EvaluationResult {
  leadStatement: string;
  rfqCode: string;
  summary: string;
  criteria: CriterionWeight[];
  suppliers: VerifiedSupplierEvaluation[];
  flags: EvaluationFlag[];
  personalDataRedacted: boolean;
  explanation: string;
  footer: string;
  mathCheckSummary: {
    verifiedCount: number;
    correctedCount: number;
    notes: string[];
  };
}

export interface RawEvaluationResponse {
  rfqCode: string;
  summary: string;
  criteria: { name: string; weightPercent: number }[];
  suppliers: RawSupplierEvaluation[];
  flags: EvaluationFlag[];
  personalDataRedacted: boolean;
  explanation: string;
  footer: string;
}

export interface RedactionCounts {
  tin: number;
  phone: number;
  email: number;
}

export interface RedactionResult {
  redactedText: string;
  counts: RedactionCounts;
  total: number;
  types: Array<'TIN' | 'phone number' | 'email address'>;
}

export interface DecisionLogEntry {
  id: string;
  timestamp: string;
  rfqCode: string;
  action: 'Approved shortlist' | 'Overridden' | 'Human review requested';
  supplierCode?: string;
  shortlistSummary: string;
  reason?: string;
}

export interface SupplierNotice {
  supplierCode: SupplierCode;
  subject: string;
  body: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  redactedTypes?: Array<'TIN' | 'phone number' | 'email address'>;
}
