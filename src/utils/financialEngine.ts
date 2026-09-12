import {
  AffordabilityStatus,
  DecisionResult,
  FlexibleExpense,
  ForecastDay,
  InstallmentOption,
  PaymentScheduleItem,
  PurchaseRequest,
  RecommendedPaymentMethod,
  UserFinancialProfile,
} from '../types';

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function daysBetween(startStr: string, endStr: string): number {
  const d1 = new Date(startStr + 'T00:00:00').getTime();
  const d2 = new Date(endStr + 'T00:00:00').getTime();
  return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
}

// walks the calendar day by day and tracks balance with vs. without the purchase going through
export function simulateCashflow(
  profile: UserFinancialProfile,
  startDateStr: string,
  horizonDays: number = 60,
  extraPayments: PaymentScheduleItem[] = [],
  monthlyFlexibleReduction: number = 0
): ForecastDay[] {
  const trajectory: ForecastDay[] = [];
  let runningBalance = profile.currentBalance;
  let runningWithPurchase = profile.currentBalance;

  // Calculate daily flexible spending baseline
  const totalMonthlyFlexible = profile.flexibleExpenses.reduce(
    (sum, e) => sum + e.monthlyAmount,
    0
  );
  const adjustedMonthlyFlexible = Math.max(
    0,
    totalMonthlyFlexible - monthlyFlexibleReduction
  );
  const dailyFlexibleBase = totalMonthlyFlexible / 30;
  const dailyFlexibleAdjusted = adjustedMonthlyFlexible / 30;

  for (let day = 0; day <= horizonDays; day++) {
    const currentDate = addDays(startDateStr, day);
    const dayEvents: string[] = [];

    let dayIncome = 0;
    let dayEssentialOutflow = 0;

    for (const inc of profile.confirmedIncome) {
      if (inc.date === currentDate) {
        dayIncome += inc.amount;
        dayEvents.push(`Income: +$${inc.amount} (${inc.source})`);
      } else if (inc.isRecurring && inc.frequencyDays) {
        const diff = daysBetween(inc.date, currentDate);
        if (diff > 0 && diff % inc.frequencyDays === 0) {
          dayIncome += inc.amount;
          dayEvents.push(`Recurring Income: +$${inc.amount} (${inc.source})`);
        }
      }
    }

    for (const rec of profile.recurringExpenses) {
      if (rec.dueDate === currentDate) {
        dayEssentialOutflow += rec.amount;
        dayEvents.push(`Bill: -$${rec.amount} (${rec.name})`);
      } else {
        // Assume monthly recurrence around same day of month
        const recDay = parseInt(rec.dueDate.split('-')[2], 10);
        const curDay = parseInt(currentDate.split('-')[2], 10);
        if (recDay === curDay && currentDate > rec.dueDate) {
          dayEssentialOutflow += rec.amount;
          dayEvents.push(`Monthly Bill: -$${rec.amount} (${rec.name})`);
        }
      }
    }

    for (const pend of profile.pendingPayments) {
      if (pend.dueDate === currentDate) {
        dayEssentialOutflow += pend.amount;
        dayEvents.push(`Pending: -$${pend.amount} (${pend.payee})`);
      }
    }

    // Baseline daily flexible cost
    const dayFlexibleOutflow = dailyFlexibleBase;
    const dayFlexibleAdjustedOutflow = dailyFlexibleAdjusted;

    // Check if extra payments (the requested purchase or installments) hit today
    let purchaseOutflowToday = 0;
    for (const ep of extraPayments) {
      if (ep.date === currentDate) {
        purchaseOutflowToday += ep.amount;
        dayEvents.push(`Purchase payment: -$${ep.amount}`);
      }
    }

    // Update balances
    runningBalance += dayIncome - dayEssentialOutflow - dayFlexibleOutflow;
    runningWithPurchase +=
      dayIncome -
      dayEssentialOutflow -
      dayFlexibleAdjustedOutflow -
      purchaseOutflowToday;

    trajectory.push({
      date: currentDate,
      balanceWithoutPurchase: Math.round(runningBalance * 100) / 100,
      balanceWithPurchase: Math.round(runningWithPurchase * 100) / 100,
      minimumBuffer: profile.minimumBalanceBuffer,
      events: dayEvents,
    });
  }

  return trajectory;
}

// the ceiling on today's payment - whatever's left over after the tightest day in the forecast
export function calculateAmountSafeToPay(
  profile: UserFinancialProfile,
  startDateStr: string,
  horizonDays: number = 60
): number {
  const baseline = simulateCashflow(profile, startDateStr, horizonDays, []);
  let minHeadroom = Number.POSITIVE_INFINITY;

  for (const day of baseline) {
    const headroom = day.balanceWithoutPurchase - profile.minimumBalanceBuffer;
    if (headroom < minHeadroom) {
      minHeadroom = headroom;
    }
  }

  const safeToday = Math.max(0, Math.floor(minHeadroom));
  const liquidMax = Math.max(0, profile.currentBalance - profile.minimumBalanceBuffer); // can't spend cash we don't have today either way
  return Math.min(safeToday, liquidMax);
}

// brute-forces each day in the horizon and re-runs the simulation until one date stays above buffer
export function findEarliestDateForFullPayment(
  profile: UserFinancialProfile,
  cost: number,
  startDateStr: string,
  horizonDays: number = 60
): string {
  for (let d = 0; d <= horizonDays; d++) {
    const targetDate = addDays(startDateStr, d);
    const schedule: PaymentScheduleItem[] = [{ date: targetDate, amount: cost }];
    const sim = simulateCashflow(profile, startDateStr, horizonDays, schedule);

    const violates = sim.some(
      (day) => day.balanceWithPurchase < profile.minimumBalanceBuffer
    );
    if (!violates) {
      return targetDate;
    }
  }
  return 'N/A';
}

// tries each installment option in order and returns the first one that never breaches the buffer
export function evaluateInstallmentPlans(
  profile: UserFinancialProfile,
  cost: number,
  startDateStr: string,
  customOptions?: InstallmentOption[],
  monthlyFlexibleReduction: number = 0
): { plan: PaymentScheduleItem[]; optionName: string; isSafe: boolean } | null {
  // fall back to a standard BNPL-style menu if the request didn't specify its own options
  const options: InstallmentOption[] = customOptions && customOptions.length > 0
    ? customOptions
    : [
        // Klarna/Afterpay-style
        {
          id: 'pay_in_4',
          provider: '4-Pay Bi-weekly (0% APR)',
          numberOfInstallments: 4,
          cadenceDays: 14,
          downPayment: Math.round((cost / 4) * 100) / 100,
          installmentAmount: Math.round((cost / 4) * 100) / 100,
          totalCost: cost,
          aprOrFeePercent: 0,
        },
        {
          id: 'monthly_3',
          provider: '3-Month Installment Plan',
          numberOfInstallments: 3,
          cadenceDays: 30,
          downPayment: Math.round((cost / 3) * 100) / 100,
          installmentAmount: Math.round((cost / 3) * 100) / 100,
          totalCost: cost,
          aprOrFeePercent: 0,
        },
        {
          id: 'monthly_6',
          provider: '6-Month Extended Plan',
          numberOfInstallments: 6,
          cadenceDays: 30,
          downPayment: Math.round((cost / 6) * 100) / 100,
          installmentAmount: Math.round((cost / 6) * 100) / 100,
          totalCost: cost,
          aprOrFeePercent: 0,
        },
      ];

  for (const opt of options) {
    const schedule: PaymentScheduleItem[] = [];
    for (let i = 0; i < opt.numberOfInstallments; i++) {
      const pDate = addDays(startDateStr, i * opt.cadenceDays);
      const pAmount = i === 0 ? opt.downPayment : opt.installmentAmount;
      schedule.push({
        date: pDate,
        amount: pAmount,
        description: `Installment ${i + 1} of ${opt.numberOfInstallments} (${opt.provider})`,
      });
    }

    const sim = simulateCashflow(
      profile,
      startDateStr,
      Math.max(60, opt.numberOfInstallments * opt.cadenceDays + 10),
      schedule,
      monthlyFlexibleReduction
    );

    const safe = !sim.some(
      (day) => day.balanceWithPurchase < profile.minimumBalanceBuffer
    );

    if (safe) {
      return { plan: schedule, optionName: opt.provider, isSafe: true };
    }
  }

  return null;
}

export function calculateSpendingAdjustments(
  profile: UserFinancialProfile,
  requiredMonthlySavings: number
): { reductionAmount: number; description: string } {
  if (requiredMonthlySavings <= 0 || profile.flexibleExpenses.length === 0) {
    return { reductionAmount: 0, description: 'None' };
  }

  const sorted = [...profile.flexibleExpenses].sort(
    (a, b) => a.priorityRank - b.priorityRank
  );

  let accumulated = 0;
  const cuts: string[] = [];

  for (const exp of sorted) {
    const maxReduction = (exp.monthlyAmount * exp.canReducePercent) / 100;
    if (maxReduction <= 0) continue;

    const needed = requiredMonthlySavings - accumulated;
    const cutAmount = Math.min(maxReduction, needed);
    accumulated += cutAmount;

    cuts.push(`Reduce ${exp.name} by $${Math.round(cutAmount)}/month`);

    if (accumulated >= requiredMonthlySavings) {
      break;
    }
  }

  if (accumulated === 0) {
    return {
      reductionAmount: 0,
      description: 'None (no flexible expenses available to reduce)',
    };
  }

  return {
    reductionAmount: accumulated,
    description: cuts.join(', '),
  };
}

// the actual decision tree: full payment -> installments -> installments + spending cuts -> wait -> decline
export function decideAffordability(
  profile: UserFinancialProfile,
  request: PurchaseRequest,
  horizonDays: number = 60
): DecisionResult {
  const amountSafeToday = calculateAmountSafeToPay(
    profile,
    request.requestDate,
    horizonDays
  );
  const earliestDate = findEarliestDateForFullPayment(
    profile,
    request.itemCost,
    request.requestDate,
    horizonDays
  );

  let affordabilityStatus: AffordabilityStatus;
  let recommendedPaymentMethod: RecommendedPaymentMethod;
  let paymentPlan: PaymentScheduleItem[] = [];
  let spendingChangesNeeded = 'None';
  let decisionExplanation = '';
  let flexibleCutsApplied = 0;

  if (amountSafeToday >= request.itemCost) {
    affordabilityStatus = 'affordable_now';
    recommendedPaymentMethod = 'pay_in_full';
    paymentPlan = [{ date: request.requestDate, amount: request.itemCost }];
    spendingChangesNeeded = 'None';
    decisionExplanation = `You have $${profile.currentBalance.toLocaleString()} available. After paying $${request.itemCost.toLocaleString()} in full today, your projected balance remains safely above your preferred $${profile.minimumBalanceBuffer.toLocaleString()} emergency cushion through all upcoming commitments.`;
  } else {
    // can't cover it outright - see if a plain installment plan (no belt-tightening) holds up
    const installmentResult = evaluateInstallmentPlans(
      profile,
      request.itemCost,
      request.requestDate,
      request.availableInstallmentOptions,
      0
    );

    if (installmentResult && installmentResult.isSafe) {
      affordabilityStatus = 'affordable_with_plan';
      recommendedPaymentMethod = 'installments';
      paymentPlan = installmentResult.plan;
      spendingChangesNeeded = 'None';
      decisionExplanation = `Paying $${request.itemCost.toLocaleString()} in full today would leave only $${Math.round(profile.currentBalance - request.itemCost).toLocaleString()}, risking your $${profile.minimumBalanceBuffer.toLocaleString()} buffer before the next income. Using ${installmentResult.optionName} keeps each installment safely within cashflow while preserving your cushion.`;
    } else {
      // plain installments don't fit - see if trimming flexible spending buys enough room
      const totalFlexible = profile.flexibleExpenses.reduce(
        (sum, e) => sum + (e.monthlyAmount * e.canReducePercent) / 100,
        0
      );

      const monthlyDeficit = Math.max(50, Math.round(request.itemCost / 3 - amountSafeToday / 2));
      const cuts = calculateSpendingAdjustments(profile, monthlyDeficit);

      const installmentWithCuts = cuts.reductionAmount > 0
        ? evaluateInstallmentPlans(
            profile,
            request.itemCost,
            request.requestDate,
            request.availableInstallmentOptions,
            cuts.reductionAmount
          )
        : null;

      if (installmentWithCuts && installmentWithCuts.isSafe && profile.willingnessToCutDiscretionary !== 'none') {
        affordabilityStatus = 'affordable_with_plan';
        recommendedPaymentMethod = 'installments';
        paymentPlan = installmentWithCuts.plan;
        spendingChangesNeeded = cuts.description;
        flexibleCutsApplied = cuts.reductionAmount;
        decisionExplanation = `Safe to proceed with ${installmentWithCuts.optionName} only if you adjust flexible spending (${cuts.description}). This protects your $${profile.minimumBalanceBuffer.toLocaleString()} safety cushion against scheduled bills.`;
      } else if (earliestDate !== 'N/A') {
        // no plan works today, but there's a date down the line where it's safe
        affordabilityStatus = 'affordable_later';
        recommendedPaymentMethod = 'wait';
        paymentPlan = [{ date: earliestDate, amount: request.itemCost }];
        spendingChangesNeeded = 'None';
        const daysToWait = daysBetween(request.requestDate, earliestDate);
        decisionExplanation = `Currently, you can only safely pay $${amountSafeToday.toLocaleString()} today. To pay in full without breaching your $${profile.minimumBalanceBuffer.toLocaleString()} safety reserve, wait ${daysToWait} days until ${earliestDate} after your upcoming confirmed income arrives.`;
      } else {
        // doesn't fit anywhere in the 60-day window
        affordabilityStatus = 'unaffordable';
        recommendedPaymentMethod = 'do_not_proceed';
        paymentPlan = [];
        spendingChangesNeeded = cuts.reductionAmount > 0
          ? `${cuts.description} (still insufficient for full coverage)`
          : 'Expense exceeds safe liquidity boundaries';
        decisionExplanation = `This purchase is not safely affordable within your 60-day forecast. Paying $${request.itemCost.toLocaleString()} would severely violate your $${profile.minimumBalanceBuffer.toLocaleString()} buffer and jeopardize upcoming essential obligations. We advise waiting or choosing a lower-cost alternative.`;
      }
    }
  }

  // re-run with whatever plan we landed on so the chart/UI shows the actual projected path
  const fullSimulation = simulateCashflow(
    profile,
    request.requestDate,
    horizonDays,
    paymentPlan,
    flexibleCutsApplied
  );

  let minBalance = Number.POSITIVE_INFINITY;
  let minDate = request.requestDate;
  for (const day of fullSimulation) {
    if (day.balanceWithPurchase < minBalance) {
      minBalance = day.balanceWithPurchase;
      minDate = day.date;
    }
  }

  // only counts as a violation if we're actually telling them to spend - "wait"/"decline" can't violate anything
  const isProceeding =
    recommendedPaymentMethod === 'pay_in_full' ||
    recommendedPaymentMethod === 'installments';

  const cushionViolationRisk = isProceeding ? minBalance < profile.minimumBalanceBuffer : false;

  return {
    requestId: request.id,
    amountSafeToPay: amountSafeToday,
    affordabilityStatus,
    recommendedPaymentMethod,
    paymentPlan,
    earliestDateForFullPayment: earliestDate,
    spendingChangesNeeded,
    decisionExplanation,
    cushionViolationRisk,
    minProjectedBalance: Math.round(minBalance * 100) / 100,
    minProjectedDate: minDate,
    forecastHorizonDays: horizonDays,
    projectedBalances: fullSimulation,
    confidenceScore: 0.96,
  };
}
