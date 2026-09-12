import React, { useState, useEffect } from 'react';
import {
  AffordabilityStatus,
  DecisionResult,
  PurchaseRequest,
  RecommendedPaymentMethod,
  UserFinancialProfile,
} from '../types';
import { ForecastChart } from './ForecastChart';
import { MediaUploader } from './MediaUploader';
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  CreditCard,
  Scissors,
  CheckCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  TrendingDown,
  DollarSign,
  User,
  Zap,
} from 'lucide-react';

interface InteractiveAdvisorProps {
  currentProfile: UserFinancialProfile;
  profiles: Record<string, UserFinancialProfile>;
  onSelectProfile: (id: string) => void;
  onProfileUpdated?: (updated: UserFinancialProfile) => void;
}

export const InteractiveAdvisor: React.FC<InteractiveAdvisorProps> = ({
  currentProfile,
  profiles,
  onSelectProfile,
}) => {
  // Form state
  const [requestedItem, setRequestedItem] = useState('Apple MacBook Pro M3');
  const [itemCost, setItemCost] = useState<number>(1400);
  const [requestDate, setRequestDate] = useState('2026-09-12');
  const [category, setCategory] = useState('Electronics');
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [notesOrContext, setNotesOrContext] = useState(
    'Need a reliable machine for work and freelance video editing.'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [decision, setDecision] = useState<DecisionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Quick preset queries
  const presets = [
    {
      title: 'Work Laptop',
      cost: 1400,
      item: 'Apple MacBook Pro M3',
      cat: 'Electronics',
      urgency: 'medium',
      context: 'Primary laptop for remote work and freelancing.',
    },
    {
      title: 'iPhone 16 Pro',
      cost: 1199,
      item: 'iPhone 16 Pro (256GB)',
      cat: 'Electronics',
      urgency: 'low',
      context: 'Smartphone upgrade, current phone still works.',
    },
    {
      title: 'Emergency Car Repair',
      cost: 650,
      item: 'Front Brakes & Rotors Replacement',
      cat: 'Automotive',
      urgency: 'critical',
      context: 'Mechanic inspection found brake pads worn to 2mm.',
    },
    {
      title: 'Desk & Ergonomic Chair',
      cost: 480,
      item: 'Autonomous ErgoChair Pro',
      cat: 'Furniture',
      urgency: 'low',
      context: 'To improve ergonomics and avoid lower back strain.',
    },
    {
      title: 'Ski Vacation Trip',
      cost: 850,
      item: 'Weekend Ski Resort Package',
      cat: 'Travel',
      urgency: 'low',
      context: 'Friends group trip next month.',
    },
  ];

  const handleApplyPreset = (preset: (typeof presets)[0]) => {
    setRequestedItem(preset.item);
    setItemCost(preset.cost);
    setCategory(preset.cat);
    setUrgency(preset.urgency as any);
    setNotesOrContext(preset.context);
  };

  const handleRunAnalysis = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    const purchaseRequest: PurchaseRequest = {
      id: `REQ-${Date.now()}`,
      userId: currentProfile.id,
      requestedItem,
      itemCost: Number(itemCost) || 0,
      requestDate,
      category,
      urgency,
      notesOrContext,
    };

    try {
      const res = await fetch('/api/analyze-expense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: currentProfile,
          request: purchaseRequest,
        }),
      });

      if (!res.ok) {
        throw new Error('Analysis request failed');
      }

      const data: DecisionResult = await res.json();
      setDecision(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error computing decision');
    } finally {
      setIsLoading(false);
    }
  };

  // Run analysis initially on mount or profile switch
  useEffect(() => {
    handleRunAnalysis();
  }, [currentProfile.id]);

  // Status styling helpers
  const getStatusBadge = (status: AffordabilityStatus) => {
    switch (status) {
      case 'affordable_now':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Affordable Now
          </span>
        );
      case 'affordable_with_plan':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
            <CreditCard className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            Affordable With Plan
          </span>
        );
      case 'affordable_later':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Affordable Later (Wait)
          </span>
        );
      case 'unaffordable':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            Unaffordable
          </span>
        );
    }
  };

  const getMethodBadge = (method: RecommendedPaymentMethod) => {
    const labels: Record<RecommendedPaymentMethod, string> = {
      pay_in_full: 'Pay in Full (Safe Today)',
      installments: 'Use Recommended Installment Schedule',
      partial_payment: 'Partial Down-payment + Balance Later',
      wait: 'Wait For Upcoming Income',
      do_not_proceed: 'Do Not Proceed (High Risk)',
    };
    return (
      <span className="font-semibold text-stone-900 dark:text-stone-100 bg-stone-100 dark:bg-stone-800 px-2.5 py-1 rounded-md text-xs border border-stone-200 dark:border-stone-700">
        {labels[method]}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-stone-900 text-white rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-stone-800 flex items-center justify-center border border-stone-700">
              <User className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-400 uppercase tracking-wider font-semibold">
                  Active Financial Profile
                </span>
                <span className="text-stone-500 text-xs">•</span>
                <span className="text-xs text-stone-400 capitalize">
                  {currentProfile.riskTolerance} Risk Strategy
                </span>
              </div>
              <h2 className="text-lg font-bold text-white">{currentProfile.name}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-stone-800/80 p-2 rounded-xl border border-stone-700/60 text-xs">
            <div>
              <span className="text-stone-400 block text-[11px]">Current Balance</span>
              <span className="font-bold text-sm text-emerald-400">
                ${currentProfile.currentBalance.toLocaleString()}
              </span>
            </div>
            <div className="w-px h-7 bg-stone-700" />
            <div>
              <span className="text-stone-400 block text-[11px]">Emergency Buffer</span>
              <span className="font-bold text-sm text-amber-300">
                ${currentProfile.minimumBalanceBuffer.toLocaleString()}
              </span>
            </div>
            <div className="w-px h-7 bg-stone-700" />
            <div>
              <span className="text-stone-400 block text-[11px]">Switch Profile</span>
              <select
                id="select-user-profile"
                value={currentProfile.id}
                onChange={(e) => onSelectProfile(e.target.value)}
                className="bg-stone-900 border border-stone-700 text-white rounded px-2 py-0.5 text-xs font-medium cursor-pointer"
              >
                {(Object.values(profiles) as UserFinancialProfile[]).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name.split(' (')[0]} (${p.currentBalance.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Purchase Affordability Inquiry
              </h3>
              <span className="text-[11px] text-stone-700 dark:text-stone-400">“Can I afford this?”</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                Quick Sample Inquiries
              </label>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="text-xs px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:border-emerald-500 dark:hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/40 text-stone-700 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
                  >
                    {p.title} (${p.cost})
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Requested Item / Expense
                </label>
                <input
                  id="input-requested-item"
                  type="text"
                  value={requestedItem}
                  onChange={(e) => setRequestedItem(e.target.value)}
                  placeholder="e.g. Apple MacBook Pro M3"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Total Cost ($)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-stone-700 dark:text-stone-400 text-sm">$</span>
                    <input
                      id="input-item-cost"
                      type="number"
                      min={1}
                      value={itemCost}
                      onChange={(e) => setItemCost(parseFloat(e.target.value) || 0)}
                      className="w-full pl-7 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Category
                  </label>
                  <select
                    id="select-item-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Automotive">Automotive</option>
                    <option value="Travel">Travel</option>
                    <option value="Medical">Medical / Health</option>
                    <option value="Appliances">Appliances</option>
                    <option value="Personal">Personal / Leisure</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Request Date
                  </label>
                  <input
                    id="input-request-date"
                    type="date"
                    value={requestDate}
                    onChange={(e) => setRequestDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Urgency
                  </label>
                  <select
                    id="select-item-urgency"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                  >
                    <option value="low">Low (Discretionary)</option>
                    <option value="medium">Medium (Standard)</option>
                    <option value="high">High (Time-sensitive)</option>
                    <option value="critical">Critical (Emergency)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Context, Message, or Trade-off Willingness
                </label>
                <textarea
                  id="input-notes-context"
                  rows={2}
                  value={notesOrContext}
                  onChange={(e) => setNotesOrContext(e.target.value)}
                  placeholder="e.g. Broken laptop replacement, willing to cut coffee / dining"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
                />
              </div>

              <MediaUploader
                onMediaExtracted={(data) => {
                  if (data.requestedItem) setRequestedItem(data.requestedItem);
                  if (data.itemCost) setItemCost(data.itemCost);
                  if (data.category) setCategory(data.category);
                  if (data.notesOrContext) setNotesOrContext(data.notesOrContext);
                }}
              />

              <button
                id="btn-evaluate-affordability"
                onClick={handleRunAnalysis}
                disabled={isLoading || itemCost <= 0}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-stone-900 dark:bg-emerald-600 hover:bg-stone-800 dark:hover:bg-emerald-500 disabled:bg-stone-300 dark:disabled:bg-stone-800 text-white font-medium text-sm transition-colors shadow-xs cursor-pointer"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Simulating Cashflow & Buffer...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Evaluate Affordability with AI Agent</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {errorMsg}
            </div>
          )}

          {decision && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4 mb-4">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-stone-700 dark:text-stone-400 uppercase">
                      Decision Verdict
                    </span>
                    <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                      {requestedItem} (${itemCost.toLocaleString()})
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(decision.affordabilityStatus)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80">
                    <div className="flex items-center justify-between text-xs text-stone-700 dark:text-stone-300 mb-1">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">1. Safe to Pay Today</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="text-xl font-bold text-stone-900 dark:text-stone-100">
                      ${decision.amountSafeToPay.toLocaleString()}
                    </div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-1">
                      Max amount payable today without breaching your ${currentProfile.minimumBalanceBuffer.toLocaleString()} buffer across 60 days.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80">
                    <div className="flex items-center justify-between text-xs text-stone-700 dark:text-stone-300 mb-1">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">2. Recommended Method</span>
                      <CreditCard className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    </div>
                    <div className="mt-1">{getMethodBadge(decision.recommendedPaymentMethod)}</div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-1.5">
                      Safest channel to protect liquidity.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80">
                    <div className="flex items-center justify-between text-xs text-stone-700 dark:text-stone-300 mb-1">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">3. Earliest Full Pay Date</span>
                      <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="text-lg font-bold text-stone-900 dark:text-stone-100 font-mono">
                      {decision.earliestDateForFullPayment}
                    </div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-1">
                      Date when accumulated net cashflow allows 100% upfront settlement.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80">
                    <div className="flex items-center justify-between text-xs text-stone-700 dark:text-stone-300 mb-1">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">4. Spending Changes Needed</span>
                      <Scissors className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 line-clamp-2">
                      {decision.spendingChangesNeeded}
                    </div>
                    <p className="text-[11px] text-stone-700 dark:text-stone-400 mt-1">
                      Flexible spending reductions required to safeguard essential commitments.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/80 mb-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-900 dark:text-stone-100 mb-2">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      5. Structured Payment Plan
                    </span>
                    <span className="text-[11px] text-stone-700 dark:text-stone-400">
                      {decision.paymentPlan.length} Scheduled Installments
                    </span>
                  </div>

                  {decision.paymentPlan.length === 0 ? (
                    <p className="text-xs text-stone-700 dark:text-stone-400 italic">
                      No payment plan recommended (Purchase advised against).
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {decision.paymentPlan.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-white dark:bg-stone-900 p-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs"
                        >
                          <span className="text-[10px] text-stone-700 dark:text-stone-400 block uppercase font-medium">
                            Part {idx + 1} • {item.date}
                          </span>
                          <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            ${item.amount.toLocaleString()}
                          </span>
                          {item.description && (
                            <span className="text-[10px] text-stone-700 dark:text-stone-400 block truncate">
                              {item.description}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider mb-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>6. Decision Explanation & Rationale</span>
                    {decision.aiEnhanced && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-200/70 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-normal">
                        Gemini AI Grounded
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 leading-relaxed">
                    {decision.decisionExplanation}
                  </p>
                </div>
              </div>

              <ForecastChart
                data={decision.projectedBalances}
                minimumBuffer={currentProfile.minimumBalanceBuffer}
                itemName={requestedItem}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
