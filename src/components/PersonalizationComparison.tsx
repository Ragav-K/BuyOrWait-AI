import React, { useState } from 'react';
import { sampleUserProfiles } from '../data/sampleDataset';
import { decideAffordability } from '../utils/financialEngine';
import { PurchaseRequest, UserFinancialProfile } from '../types';
import {
  Scale,
  ShieldCheck,
  Calendar,
  CreditCard,
  Scissors,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingDown,
  User,
  Info,
} from 'lucide-react';
import { ForecastChart } from './ForecastChart';

export const PersonalizationComparison: React.FC = () => {
  const [purchaseCost, setPurchaseCost] = useState<number>(1400);
  const [itemName, setItemName] = useState<string>('Apple MacBook Pro M3');
  const [requestDate, setRequestDate] = useState<string>('2026-09-12');

  const profileAlex = sampleUserProfiles.user_alex;
  const profileJordan = sampleUserProfiles.user_jordan;

  const testRequest: PurchaseRequest = {
    id: 'COMPARE-REQ',
    userId: 'compare',
    requestedItem: itemName,
    itemCost: purchaseCost,
    requestDate: requestDate,
    category: 'Electronics',
    urgency: 'medium',
  };

  const decisionAlex = decideAffordability(profileAlex, testRequest, 60);
  const decisionJordan = decideAffordability(profileJordan, testRequest, 60);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/80 flex items-center justify-center text-sky-700 dark:text-sky-300">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              Personalization Proof: Same Starting Balance ($3,200), Different Decisions
            </h2>
            <p className="text-xs text-stone-700 dark:text-stone-400">
              A standard balance check would treat both users identically. Our agent accounts for upcoming obligations, income cadence, emergency cushion demands, and discretionary willingness.
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-stone-700 dark:text-stone-300">Item Under Test:</span>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-medium text-stone-900 dark:text-stone-100 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-stone-700 dark:text-stone-300">Price:</span>
            <div className="relative">
              <span className="absolute left-2 top-1 text-stone-700 dark:text-stone-400">$</span>
              <input
                type="number"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(Number(e.target.value) || 0)}
                className="w-24 pl-5 pr-2 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 font-medium text-stone-900 dark:text-stone-100 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-auto text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-800">
            <Info className="w-3.5 h-3.5" />
            <span>Identical Starting Balance: $3,200.00 for both users</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-xs">
          <div className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-950/80 flex items-center justify-center text-amber-800 dark:text-amber-300 font-bold text-xs">
                  A
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 dark:text-stone-100 text-sm">Alex Rivera</h3>
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                    Conservative Profile • High Buffer Needed
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 uppercase">
                {decisionAlex.affordabilityStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-stone-200/60 dark:border-stone-700/60 text-xs">
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Current Balance</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">$3,200</span>
              </div>
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Required Cushion</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">$1,800</span>
              </div>
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Next Paycheck</span>
                <span className="font-semibold text-stone-700 dark:text-stone-300">Sep 25 (13d)</span>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-400 uppercase tracking-wider block mb-2">
                Commitments Before Payday:
              </span>
              <ul className="text-xs space-y-1.5 text-stone-700 dark:text-stone-300">
                <li className="flex justify-between">
                  <span>• Credit Card Statement (Sep 16):</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">-$420</span>
                </li>
                <li className="flex justify-between">
                  <span>• Utilities & Electric (Sep 18):</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">-$180</span>
                </li>
                <li className="flex justify-between">
                  <span>• Apartment Rent (Oct 01):</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">-$1,450</span>
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-amber-900 dark:text-amber-300">Safe to Pay Today:</span>
                <span className="text-base font-bold text-amber-900 dark:text-amber-200 font-mono">
                  ${decisionAlex.amountSafeToPay}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-amber-900 dark:text-amber-300">Recommended Method:</span>
                <span className="font-medium text-amber-800 dark:text-amber-300 capitalize">
                  {decisionAlex.recommendedPaymentMethod.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-amber-900 dark:text-amber-300">Earliest Safe Date:</span>
                <span className="font-bold text-amber-950 dark:text-amber-200 font-mono">
                  {decisionAlex.earliestDateForFullPayment}
                </span>
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 pt-2 border-t border-amber-200/60 dark:border-amber-800/60 leading-relaxed">
                {decisionAlex.decisionExplanation}
              </p>
            </div>

            <ForecastChart
              data={decisionAlex.projectedBalances}
              minimumBuffer={profileAlex.minimumBalanceBuffer}
              itemName={itemName}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-xs">
          <div className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 flex items-center justify-center text-emerald-800 dark:text-emerald-300 font-bold text-xs">
                  B
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 dark:text-stone-100 text-sm">Jordan Chen</h3>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    Flexible Budgeter • Upcoming Paycheck in 3 Days
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 uppercase">
                {decisionJordan.affordabilityStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-stone-200/60 dark:border-stone-700/60 text-xs">
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Current Balance</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">$3,200</span>
              </div>
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Required Cushion</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">$800</span>
              </div>
              <div>
                <span className="text-stone-700 dark:text-stone-400 block text-[10px]">Next Paycheck</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Sep 15 (+$2,800)</span>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-400 uppercase tracking-wider block mb-2">
                Commitments & Flexibility:
              </span>
              <ul className="text-xs space-y-1.5 text-stone-700 dark:text-stone-300">
                <li className="flex justify-between">
                  <span>• Confirmed Paycheck (Sep 15):</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">+$2,800</span>
                </li>
                <li className="flex justify-between">
                  <span>• Shared Loft Rent (Oct 01):</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">-$950</span>
                </li>
                <li className="flex justify-between">
                  <span>• Discretionary Trimming:</span>
                  <span className="font-semibold text-sky-600 dark:text-sky-400">Willing to cut dining ($225/mo)</span>
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-emerald-900 dark:text-emerald-300">Safe to Pay Today:</span>
                <span className="text-base font-bold text-emerald-900 dark:text-emerald-200 font-mono">
                  ${decisionJordan.amountSafeToPay.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-emerald-900 dark:text-emerald-300">Recommended Method:</span>
                <span className="font-medium text-emerald-800 dark:text-emerald-300 capitalize">
                  {decisionJordan.recommendedPaymentMethod.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold text-emerald-900 dark:text-emerald-300">Earliest Safe Date:</span>
                <span className="font-bold text-emerald-950 dark:text-emerald-200 font-mono">
                  {decisionJordan.earliestDateForFullPayment}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60 leading-relaxed">
                {decisionJordan.decisionExplanation}
              </p>
            </div>

            <ForecastChart
              data={decisionJordan.projectedBalances}
              minimumBuffer={profileJordan.minimumBalanceBuffer}
              itemName={itemName}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
