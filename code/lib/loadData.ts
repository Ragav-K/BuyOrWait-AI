import fs from 'fs';
import path from 'path';
import { parseCsv } from './csv';
import {
  ExchangeRate, FinancialEvent, FinancialProfile, ImageRef, Message,
  PaymentOption, PurchaseRequest,
} from './types';

const num = (s: string): number => (s === '' ? NaN : Number(s));
const numOrNull = (s: string): number | null => (s === '' ? null : Number(s));
const strOrNull = (s: string): string | null => (s === '' ? null : s);
const pipeList = (s: string): string[] => (s === '' ? [] : s.split('|').map((x) => x.trim()).filter(Boolean));

export interface Dataset {
  requests: PurchaseRequest[];
  profiles: Map<string, FinancialProfile>;
  eventsByUser: Map<string, FinancialEvent[]>;
  eventsById: Map<string, FinancialEvent>;
  rates: ExchangeRate[];
  paymentOptionsByRequest: Map<string, PaymentOption[]>;
  messagesByRequest: Map<string, Message[]>;
  messagesByUser: Map<string, Message[]>;
  imagesByEvent: Map<string, ImageRef>;
  mediaDir: string;
}

export function loadDataset(datasetDir: string): Dataset {
  const read = (file: string) => parseCsv(fs.readFileSync(path.join(datasetDir, file), 'utf8'));

  const requests: PurchaseRequest[] = read('requests.csv').map((r) => ({
    requestId: r.request_id,
    userId: r.user_id,
    requestDate: r.request_date,
    requestType: r.request_type as PurchaseRequest['requestType'],
    requestedAmount: num(r.requested_amount),
    desiredCompletionDate: r.desired_completion_date,
    allowsPartialPayment: r.allows_partial_payment === 'true',
    requestText: r.request_text,
  }));

  const profiles = new Map<string, FinancialProfile>();
  for (const r of read('financial_profiles.csv')) {
    profiles.set(r.user_id, {
      userId: r.user_id,
      homeCurrency: r.home_currency,
      currentAvailableBalance: num(r.current_available_balance),
      minimumBalanceToKeep: num(r.minimum_balance_to_keep),
      financialPriorities: pipeList(r.financial_priorities),
      protectCategories: pipeList(r.expense_categories_to_protect),
      willingToReduceCategories: pipeList(r.expense_categories_user_is_willing_to_reduce),
      willingToStopCategories: pipeList(r.expense_categories_user_is_willing_to_stop),
      paymentMethodsWillConsider: pipeList(r.payment_methods_user_will_consider) as any,
      maxInstallmentMonths: numOrNull(r.max_installment_months),
    });
  }

  const eventsByUser = new Map<string, FinancialEvent[]>();
  const eventsById = new Map<string, FinancialEvent>();
  for (const r of read('financial_events.csv')) {
    const ev: FinancialEvent = {
      eventId: r.event_id,
      userId: r.user_id,
      eventType: r.event_type,
      description: r.description,
      category: r.category,
      direction: r.direction as any,
      amount: numOrNull(r.amount),
      currency: r.currency,
      eventDate: r.event_date,
      settlementDate: r.settlement_date,
      status: r.status as any,
      linkedEventId: strOrNull(r.linked_event_id),
      flexibility: r.flexibility as any,
      minimumAllowedAmount: numOrNull(r.minimum_allowed_amount),
    };
    eventsById.set(ev.eventId, ev);
    const list = eventsByUser.get(ev.userId) || [];
    list.push(ev);
    eventsByUser.set(ev.userId, list);
  }

  const rates: ExchangeRate[] = read('exchange_rates.csv').map((r) => ({
    rateDate: r.rate_date,
    fromCurrency: r.from_currency,
    toCurrency: r.to_currency,
    rate: num(r.rate),
  }));

  const paymentOptionsByRequest = new Map<string, PaymentOption[]>();
  for (const r of read('request_payment_options.csv')) {
    const opt: PaymentOption = {
      paymentOptionId: r.payment_option_id,
      requestId: r.request_id,
      paymentMethod: r.payment_method as any,
      paymentAmount: num(r.payment_amount),
      numberOfPayments: num(r.number_of_payments),
      firstPaymentDate: r.first_payment_date,
      paymentFrequencyDays: numOrNull(r.payment_frequency_days),
      financingFee: num(r.financing_fee),
      totalPayableAmount: num(r.total_payable_amount),
    };
    const list = paymentOptionsByRequest.get(opt.requestId) || [];
    list.push(opt);
    paymentOptionsByRequest.set(opt.requestId, list);
  }

  const messagesByRequest = new Map<string, Message[]>();
  const messagesByUser = new Map<string, Message[]>();
  for (const r of read('messages.csv')) {
    const msg: Message = {
      messageId: r.message_id,
      userId: r.user_id,
      requestId: strOrNull(r.request_id),
      relatedEventId: strOrNull(r.related_event_id),
      sentAt: r.sent_at,
      sourceType: r.source_type,
      messageText: r.message_text,
    };
    if (msg.requestId) {
      const list = messagesByRequest.get(msg.requestId) || [];
      list.push(msg);
      messagesByRequest.set(msg.requestId, list);
    }
    const ulist = messagesByUser.get(msg.userId) || [];
    ulist.push(msg);
    messagesByUser.set(msg.userId, ulist);
  }

  const imagesByEvent = new Map<string, ImageRef>();
  for (const r of read('images.csv')) {
    const img: ImageRef = {
      imageId: r.image_id,
      userId: r.user_id,
      requestId: r.request_id,
      relatedEventId: r.related_event_id,
    };
    if (img.relatedEventId) imagesByEvent.set(img.relatedEventId, img);
  }

  return {
    requests, profiles, eventsByUser, eventsById, rates,
    paymentOptionsByRequest, messagesByRequest, messagesByUser, imagesByEvent,
    mediaDir: path.join(datasetDir, 'media', 'images'),
  };
}
