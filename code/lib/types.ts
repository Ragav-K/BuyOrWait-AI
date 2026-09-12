// Types mirroring dataset/*.csv columns exactly (see problem_statement.md "Files provided").

export interface FinancialProfile {
  userId: string;
  homeCurrency: string;
  currentAvailableBalance: number;
  minimumBalanceToKeep: number;
  financialPriorities: string[];
  protectCategories: string[];
  willingToReduceCategories: string[];
  willingToStopCategories: string[];
  paymentMethodsWillConsider: Array<'full_payment' | 'partial_payment' | 'installments'>;
  maxInstallmentMonths: number | null;
}

export type EventStatus = 'settled' | 'pending' | 'scheduled' | 'failed' | 'cancelled' | 'unrealized';
export type EventDirection = 'credit' | 'debit' | 'non_cash';
export type EventFlexibility = 'fixed' | 'reducible' | 'stoppable' | 'reducible_or_stoppable';

export interface FinancialEvent {
  eventId: string;
  userId: string;
  eventType: string;
  description: string;
  category: string;
  direction: EventDirection;
  amount: number | null; // null means "extract from linked image"
  currency: string;
  eventDate: string;
  settlementDate: string;
  status: EventStatus;
  linkedEventId: string | null;
  flexibility: EventFlexibility;
  minimumAllowedAmount: number | null;
}

export interface ExchangeRate {
  rateDate: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
}

export interface PaymentOption {
  paymentOptionId: string;
  requestId: string;
  paymentMethod: 'full_payment' | 'installments';
  paymentAmount: number;
  numberOfPayments: number;
  firstPaymentDate: string;
  paymentFrequencyDays: number | null;
  financingFee: number;
  totalPayableAmount: number;
}

export interface Message {
  messageId: string;
  userId: string;
  requestId: string | null;
  relatedEventId: string | null;
  sentAt: string;
  sourceType: string;
  messageText: string;
}

export interface ImageRef {
  imageId: string;
  userId: string;
  requestId: string;
  relatedEventId: string;
}

export type RequestType =
  | 'purchase' | 'travel' | 'education' | 'family_transfer' | 'debt_repayment'
  | 'investment' | 'housing' | 'emergency_expense' | 'other';

export interface PurchaseRequest {
  requestId: string;
  userId: string;
  requestDate: string;
  requestType: RequestType;
  requestedAmount: number;
  desiredCompletionDate: string;
  allowsPartialPayment: boolean;
  requestText: string;
}

export type AffordabilityStatus = 'affordable_now' | 'affordable_with_plan' | 'affordable_later' | 'not_affordable';
export type RecommendedPaymentMethod = 'full_payment' | 'partial_payment' | 'installments' | 'wait' | 'not_recommended';

export interface PlanPayment {
  date: string;
  amount: number;
}

export interface DecisionOutput {
  requestId: string;
  amountSafeToPay: number;
  affordabilityStatus: AffordabilityStatus;
  recommendedPaymentMethod: RecommendedPaymentMethod;
  paymentPlan: PlanPayment[]; // empty => "none"
  earliestDateForFullPayment: string; // '' => empty cell
  spendingChangesNeeded: string[]; // formatted stop:/reduce_to: strings, empty => "none"
  decisionExplanation: string;
}
