import React, { useState } from 'react';
import {
  FlexibleExpense,
  IncomeEvent,
  PendingPayment,
  RecurringExpense,
  UserFinancialProfile,
} from '../types';
import {
  DollarSign,
  Shield,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { sampleUserProfiles } from '../data/sampleDataset';

interface ProfileEditorProps {
  currentProfile: UserFinancialProfile;
  onSaveProfile: (profile: UserFinancialProfile) => void;
}

export const ProfileEditor: React.FC<ProfileEditorProps> = ({
  currentProfile,
  onSaveProfile,
}) => {
  const [profile, setProfile] = useState<UserFinancialProfile>(currentProfile);
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Sync if external profile changes
  React.useEffect(() => {
    setProfile(currentProfile);
  }, [currentProfile.id]);

  const handleSave = () => {
    onSaveProfile(profile);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 3000);
  };

  const handleResetToDefault = () => {
    const original = sampleUserProfiles[profile.id] || sampleUserProfiles.user_alex;
    setProfile(JSON.parse(JSON.stringify(original)));
  };

  // Add Income
  const handleAddIncome = () => {
    const newInc: IncomeEvent = {
      id: `inc_${Date.now()}`,
      source: 'Bonus / Extra Income',
      amount: 500,
      date: '2026-09-20',
      isRecurring: false,
    };
    setProfile({
      ...profile,
      confirmedIncome: [...profile.confirmedIncome, newInc],
    });
  };

  // Add Recurring Expense
  const handleAddRecurring = () => {
    const newRec: RecurringExpense = {
      id: `rec_${Date.now()}`,
      name: 'New Recurring Bill',
      amount: 100,
      dueDate: '2026-10-01',
      category: 'other',
      isEssential: true,
    };
    setProfile({
      ...profile,
      recurringExpenses: [...profile.recurringExpenses, newRec],
    });
  };

  // Add Flexible Expense
  const handleAddFlexible = () => {
    const newFlx: FlexibleExpense = {
      id: `flx_${Date.now()}`,
      name: 'Entertainment & Hobbies',
      monthlyAmount: 150,
      category: 'entertainment',
      canReducePercent: 50,
      priorityRank: 2,
    };
    setProfile({
      ...profile,
      flexibleExpenses: [...profile.flexibleExpenses, newFlx],
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            Financial Profile & Cashflow Commitments
          </h2>
          <p className="text-xs text-stone-700 dark:text-stone-400">
            Configure your balance, emergency cushion, confirmed cashflows, and flexible budget.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {showSavedToast && (
            <span className="flex items-center gap-1 text-xs text-emerald-800 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Saved!
            </span>
          )}

          <button
            onClick={handleResetToDefault}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            id="btn-save-profile"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 dark:bg-emerald-600 hover:bg-stone-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-1">
            Current Bank Balance ($)
          </label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-2.5 text-stone-700 dark:text-stone-400 text-sm">$</span>
            <input
              type="number"
              value={profile.currentBalance}
              onChange={(e) =>
                setProfile({ ...profile, currentBalance: Number(e.target.value) || 0 })
              }
              className="w-full pl-7 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-base font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <span className="text-[11px] text-stone-700 dark:text-stone-400 mt-1 block">
            Immediate liquid funds available today.
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-1">
            Minimum Safety Buffer ($)
          </label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-2.5 text-stone-700 dark:text-stone-400 text-sm">$</span>
            <input
              type="number"
              value={profile.minimumBalanceBuffer}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  minimumBalanceBuffer: Number(e.target.value) || 0,
                })
              }
              className="w-full pl-7 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-base font-bold text-amber-600 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
          <span className="text-[11px] text-stone-700 dark:text-stone-400 mt-1 block">
            Strict reserve: balance must never dip below this.
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-1">
            Risk Tolerance
          </label>
          <select
            value={profile.riskTolerance}
            onChange={(e) =>
              setProfile({ ...profile, riskTolerance: e.target.value as any })
            }
            className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-950"
          >
            <option value="conservative">Conservative (Protect Buffer First)</option>
            <option value="moderate">Moderate (Balanced)</option>
            <option value="aggressive">Aggressive (Growth/Opportunity)</option>
          </select>
          <span className="text-[11px] text-stone-700 dark:text-stone-400 mt-1 block">
            Guides threshold sensitivity.
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs">
          <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-1">
            Willingness to Cut Discretionary
          </label>
          <select
            value={profile.willingnessToCutDiscretionary}
            onChange={(e) =>
              setProfile({
                ...profile,
                willingnessToCutDiscretionary: e.target.value as any,
              })
            }
            className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-950"
          >
            <option value="none">None (Fixed Lifestyle)</option>
            <option value="low">Low (Up to 15% cut)</option>
            <option value="moderate">Moderate (Up to 35% cut)</option>
            <option value="high">High (Up to 60% cut)</option>
          </select>
          <span className="text-[11px] text-stone-700 dark:text-stone-400 mt-1 block">
            Willingness to reduce dining / subscriptions.
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Confirmed Income Events & Paychecks
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-400">
              Only guaranteed inflows used for the 60-day cashflow forecast.
            </p>
          </div>
          <button
            onClick={handleAddIncome}
            className="flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Income
          </button>
        </div>

        <div className="space-y-2">
          {profile.confirmedIncome.map((inc, i) => (
            <div
              key={inc.id}
              className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200/70 dark:border-stone-700/70 text-xs"
            >
              <div className="flex-1 min-w-[140px]">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Source</span>
                <input
                  type="text"
                  value={inc.source}
                  onChange={(e) => {
                    const list = [...profile.confirmedIncome];
                    list[i].source = e.target.value;
                    setProfile({ ...profile, confirmedIncome: list });
                  }}
                  className="w-full font-medium text-stone-900 dark:text-stone-100 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-24">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Amount ($)</span>
                <input
                  type="number"
                  value={inc.amount}
                  onChange={(e) => {
                    const list = [...profile.confirmedIncome];
                    list[i].amount = Number(e.target.value) || 0;
                    setProfile({ ...profile, confirmedIncome: list });
                  }}
                  className="w-full font-bold text-emerald-800 dark:text-emerald-400 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-32">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Date</span>
                <input
                  type="date"
                  value={inc.date}
                  onChange={(e) => {
                    const list = [...profile.confirmedIncome];
                    list[i].date = e.target.value;
                    setProfile({ ...profile, confirmedIncome: list });
                  }}
                  className="w-full text-stone-700 dark:text-stone-300 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="flex items-center gap-1.5 pt-3">
                <input
                  type="checkbox"
                  id={`rec-${inc.id}`}
                  checked={inc.isRecurring || false}
                  onChange={(e) => {
                    const list = [...profile.confirmedIncome];
                    list[i].isRecurring = e.target.checked;
                    list[i].frequencyDays = 14;
                    setProfile({ ...profile, confirmedIncome: list });
                  }}
                  className="rounded text-emerald-600"
                />
                <label htmlFor={`rec-${inc.id}`} className="text-stone-700 dark:text-stone-400 text-[11px]">
                  Every 14d
                </label>
              </div>

              <button
                onClick={() => {
                  const list = profile.confirmedIncome.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, confirmedIncome: list });
                }}
                className="p-1.5 text-stone-700 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 ml-auto"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Recurring Fixed & Essential Obligations
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-400">
              Non-negotiable bills (Rent, Utilities, Loans, Insurance).
            </p>
          </div>
          <button
            onClick={handleAddRecurring}
            className="flex items-center gap-1 text-xs font-semibold text-rose-800 dark:text-rose-300 hover:text-rose-900 dark:hover:text-rose-200 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Bill
          </button>
        </div>

        <div className="space-y-2">
          {profile.recurringExpenses.map((rec, i) => (
            <div
              key={rec.id}
              className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200/70 dark:border-stone-700/70 text-xs"
            >
              <div className="flex-1 min-w-[140px]">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Obligation</span>
                <input
                  type="text"
                  value={rec.name}
                  onChange={(e) => {
                    const list = [...profile.recurringExpenses];
                    list[i].name = e.target.value;
                    setProfile({ ...profile, recurringExpenses: list });
                  }}
                  className="w-full font-medium text-stone-900 dark:text-stone-100 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-24">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Amount ($)</span>
                <input
                  type="number"
                  value={rec.amount}
                  onChange={(e) => {
                    const list = [...profile.recurringExpenses];
                    list[i].amount = Number(e.target.value) || 0;
                    setProfile({ ...profile, recurringExpenses: list });
                  }}
                  className="w-full font-bold text-rose-600 dark:text-rose-400 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-32">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Due Date</span>
                <input
                  type="date"
                  value={rec.dueDate}
                  onChange={(e) => {
                    const list = [...profile.recurringExpenses];
                    list[i].dueDate = e.target.value;
                    setProfile({ ...profile, recurringExpenses: list });
                  }}
                  className="w-full text-stone-700 dark:text-stone-300 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <button
                onClick={() => {
                  const list = profile.recurringExpenses.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, recurringExpenses: list });
                }}
                className="p-1.5 text-stone-700 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 ml-auto"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Flexible & Discretionary Expenses (Adjustable)
            </h3>
            <p className="text-xs text-stone-700 dark:text-stone-400">
              Expenses that can be dialed back if needed to safely afford big goals.
            </p>
          </div>
          <button
            onClick={handleAddFlexible}
            className="flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-200 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Flexible Expense
          </button>
        </div>

        <div className="space-y-2">
          {profile.flexibleExpenses.map((flx, i) => (
            <div
              key={flx.id}
              className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200/70 dark:border-stone-700/70 text-xs"
            >
              <div className="flex-1 min-w-[140px]">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Category</span>
                <input
                  type="text"
                  value={flx.name}
                  onChange={(e) => {
                    const list = [...profile.flexibleExpenses];
                    list[i].name = e.target.value;
                    setProfile({ ...profile, flexibleExpenses: list });
                  }}
                  className="w-full font-medium text-stone-900 dark:text-stone-100 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-24">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">Monthly ($)</span>
                <input
                  type="number"
                  value={flx.monthlyAmount}
                  onChange={(e) => {
                    const list = [...profile.flexibleExpenses];
                    list[i].monthlyAmount = Number(e.target.value) || 0;
                    setProfile({ ...profile, flexibleExpenses: list });
                  }}
                  className="w-full font-bold text-stone-900 dark:text-stone-100 bg-transparent border-b border-stone-300 dark:border-stone-600 pb-0.5"
                />
              </div>

              <div className="w-32">
                <span className="text-[10px] text-stone-700 dark:text-stone-400 block">
                  Can Reduce ({flx.canReducePercent}%)
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={flx.canReducePercent}
                  onChange={(e) => {
                    const list = [...profile.flexibleExpenses];
                    list[i].canReducePercent = Number(e.target.value);
                    setProfile({ ...profile, flexibleExpenses: list });
                  }}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>

              <button
                onClick={() => {
                  const list = profile.flexibleExpenses.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, flexibleExpenses: list });
                }}
                className="p-1.5 text-stone-700 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 ml-auto"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
