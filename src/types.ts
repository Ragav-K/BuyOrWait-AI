export type AffordabilityStatus =
  | 'affordable_now'
  | 'affordable_with_plan'
  | 'affordable_later'
  | 'unaffordable';

export type RecommendedPaymentMethod =
  | 'pay_in_full'
  | 'installments'
  | 'partial_payment'
  | 'wait'
  | 'do_not_proceed';

export interface PaymentScheduleItem {
  date: string; // YYYY-MM-DD
  amount: number;
  description?: string;
}

export interface IncomeEvent {
  id: string;
  source: string;
  amount: number;
  date: string; // YYYY-MM-DD
  isRecurring?: boolean;
  frequencyDays?: number;
}

export interface RecurringExpense {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD of next occurrence
  category: 'rent' | 'utilities' | 'loan' | 'insurance' | 'essential_food' | 'other';
  isEssential: boolean;
}

export interface PendingPayment {
  id: string;
  payee: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  description?: string;
}

export interface FlexibleExpense {
  id: string;
  name: string;
  monthlyAmount: number;
  category: 'dining' | 'entertainment' | 'subscriptions' | 'shopping' | 'travel';
  canReducePercent: number; // 0 to 100%
  priorityRank: number; // 1 (cut first) to 5 (cut last)
}

export interface InstallmentOption {
  id: string;
  provider: string; // e.g. "Klarna / Affirm / Credit Card"
  numberOfInstallments: number;
  cadenceDays: number; // e.g. 14 for bi-weekly, 30 for monthly
  downPayment: number;
  installmentAmount: number;
  totalCost: number;
  aprOrFeePercent: number;
}

export interface UserFinancialProfile {
  id: string;
  name: string;
  currentBalance: number;
  minimumBalanceBuffer: number; // Emergency / psychological reserve cushion
  riskTolerance: 'conservative' | 'moderate' | 'aggressive';
  willingnessToCutDiscretionary: 'none' | 'low' | 'moderate' | 'high';
  confirmedIncome: IncomeEvent[];
  recurringExpenses: RecurringExpense[];
  pendingPayments: PendingPayment[];
  flexibleExpenses: FlexibleExpense[];
  preferredPaymentMethod?: 'any' | 'pay_in_full' | 'installments';
}

export interface PurchaseRequest {
  id: string;
  userId: string;
  requestedItem: string;
  itemCost: number;
  requestDate: string; // YYYY-MM-DD
  category: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  availableInstallmentOptions?: InstallmentOption[];
  notesOrContext?: string;
  mediaUrl?: string;
  mediaBase64?: string;
  mediaMimeType?: string;
}

export interface DecisionResult {
  requestId: string;
  amountSafeToPay: number;
  affordabilityStatus: AffordabilityStatus;
  recommendedPaymentMethod: RecommendedPaymentMethod;
  paymentPlan: PaymentScheduleItem[];
  earliestDateForFullPayment: string; // YYYY-MM-DD or "N/A"
  spendingChangesNeeded: string; // e.g. "Reduce dining out by $120/mo, pause gym" or "None"
  decisionExplanation: string;
  // Deep dive metrics
  cushionViolationRisk: boolean;
  minProjectedBalance: number;
  minProjectedDate: string;
  forecastHorizonDays: number;
  projectedBalances: ForecastDay[];
  confidenceScore: number;
  aiEnhanced?: boolean;
}

export interface ForecastDay {
  date: string;
  balanceWithoutPurchase: number;
  balanceWithPurchase: number;
  minimumBuffer: number;
  events: string[];
}

export interface BatchRequestItem extends PurchaseRequest {
  expectedAffordabilityStatus?: AffordabilityStatus;
  expectedPaymentMethod?: RecommendedPaymentMethod;
  userProfile?: UserFinancialProfile;
}

export interface BatchEvaluationMetrics {
  totalProcessed: number;
  safetyViolationRate: number; // Must be 0% for valid safe agent
  statusBreakdown: Record<AffordabilityStatus, number>;
  methodBreakdown: Record<RecommendedPaymentMethod, number>;
  agreementWithGroundTruth?: number; // % match when ground truth provided
  averageSafeAmount: number;
  averageDecisionTimeMs: number;
}
