import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { streamText } from 'ai';
import type { ServerResponse } from 'http';

export interface IncomingSupportMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SanitizedBankingContext {
  customerName?: string;
  customerNumber?: string;
  isLoggedIn?: boolean;
  quickBalanceVisible?: boolean;
  quickBalanceUpdatedAt?: string;
  themeMode?: string;
  selectedAccountName?: string;
  combinedBalance?: number;
  combinedAvailable?: number;
  accounts?: Array<{
    name: string;
    bsb: string;
    accountNumber: string;
    accountNumberLast4: string;
    balance: number;
    available: number;
    dailyLimit?: number;
    dailySpent?: number;
    interestRate?: string;
    quickBalanceEnabled?: boolean;
  }>;
  digitalCard?: {
    cardLast4: string;
    expiry: string;
    locked: boolean;
    internationalPayments: boolean;
    onlineShopping: boolean;
    contactlessEnabled: boolean;
    dailyCardLimit: number;
  };
  digitalCardLocked?: boolean;
  travelNotice?: boolean;
  payees?: Array<{
    name: string;
    type: string;
    bsb?: string;
    accountNumber?: string;
    payId?: string;
    billerCode?: string;
    crn?: string;
    favourite: boolean;
  }>;
  inboxMessages?: Array<{
    title: string;
    body: string;
    timestamp: string;
    unread: boolean;
    category: string;
  }>;
  cardlessCashCodes?: Array<{
    amount: number;
    accountName: string;
    createdAt: string;
    status: string;
  }>;
  sentInvitations?: string[];
  transactions?: Array<{
    date: string;
    accountName: string;
    title: string;
    subtitle?: string;
    category?: string;
    amount: number;
    reference?: string;
    pending?: boolean;
    receiptNo?: string;
    sentViaOsko?: boolean;
    recipientName?: string;
  }>;
}

export interface SupportChatResult {
  status: number;
  payload:
    | {
        reply: string;
        model: string;
      }
    | {
        error: string;
      };
}

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
const PRIMARY_FREE_MODEL = 'openrouter/free';
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 2000;
const REQUEST_TIMEOUT_MS = 30000;

let cachedFreeModels: { models: string[]; fetchedAt: number } | null = null;
const FREE_MODELS_CACHE_TTL_MS = 10 * 60 * 1000;

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function sanitizeContext(raw: unknown): SanitizedBankingContext {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;

  const accounts = Array.isArray(obj.accounts)
    ? obj.accounts.slice(0, 12).flatMap((acc) => {
        if (!acc || typeof acc !== 'object') return [];
        const a = acc as Record<string, unknown>;
        const name = sanitizeShortText(a.name, 60);
        const bsb = sanitizeShortText(a.bsb, 12);
        const accountNumber = sanitizeShortText(a.accountNumber, 20);
        const last4 =
          sanitizeShortText(a.accountNumberLast4, 6) || accountNumber.slice(-4);
        const balance = sanitizeFiniteNumber(a.balance) ?? 0;
        const available = sanitizeFiniteNumber(a.available) ?? balance;
        if (!name) return [];
        return [
          {
            name,
            bsb,
            accountNumber,
            accountNumberLast4: last4,
            balance,
            available,
            dailyLimit: sanitizeFiniteNumber(a.dailyLimit),
            dailySpent: sanitizeFiniteNumber(a.dailySpent),
            interestRate: sanitizeShortText(a.interestRate, 24) || undefined,
            quickBalanceEnabled:
              typeof a.quickBalanceEnabled === 'boolean' ? a.quickBalanceEnabled : undefined,
          },
        ];
      })
    : undefined;

  const rawTxList = Array.isArray(obj.transactions)
    ? obj.transactions
    : Array.isArray(obj.recentTransactions)
    ? obj.recentTransactions
    : null;

  const transactions = rawTxList
    ? rawTxList.slice(0, 200).flatMap((tx) => {
        if (!tx || typeof tx !== 'object') return [];
        const t = tx as Record<string, unknown>;
        const title = sanitizeShortText(t.title, 80);
        const date = sanitizeShortText(t.date, 30);
        const accountName = sanitizeShortText(t.accountName, 50);
        const amount = sanitizeFiniteNumber(t.amount) ?? 0;
        if (!title) return [];
        return [
          {
            date,
            accountName,
            title,
            subtitle: sanitizeShortText(t.subtitle, 90) || undefined,
            category: sanitizeShortText(t.category, 30) || undefined,
            amount,
            reference: sanitizeShortText(t.reference, 40) || undefined,
            pending: typeof t.pending === 'boolean' ? t.pending : undefined,
            receiptNo: sanitizeShortText(t.receiptNo, 30) || undefined,
            sentViaOsko: typeof t.sentViaOsko === 'boolean' ? t.sentViaOsko : undefined,
            recipientName: sanitizeShortText(t.recipientName, 60) || undefined,
          },
        ];
      })
    : undefined;

  const rawCard =
    obj.digitalCard && typeof obj.digitalCard === 'object'
      ? (obj.digitalCard as Record<string, unknown>)
      : null;

  const digitalCard = rawCard
    ? {
        cardLast4: sanitizeShortText(rawCard.cardLast4, 6),
        expiry: sanitizeShortText(rawCard.expiry, 10),
        locked: Boolean(rawCard.locked),
        internationalPayments: Boolean(rawCard.internationalPayments),
        onlineShopping: Boolean(rawCard.onlineShopping),
        contactlessEnabled: Boolean(rawCard.contactlessEnabled),
        dailyCardLimit: sanitizeFiniteNumber(rawCard.dailyCardLimit) ?? 2000,
      }
    : undefined;

  const payees = Array.isArray(obj.payees)
    ? obj.payees.slice(0, 50).flatMap((payee) => {
        if (!payee || typeof payee !== 'object') return [];
        const p = payee as Record<string, unknown>;
        const name = sanitizeShortText(p.name, 60);
        const type = sanitizeShortText(p.type, 16);
        if (!name || !type) return [];
        return [
          {
            name,
            type,
            bsb: sanitizeShortText(p.bsb, 12) || undefined,
            accountNumber: sanitizeShortText(p.accountNumber, 20) || undefined,
            payId: sanitizeShortText(p.payId, 80) || undefined,
            billerCode: sanitizeShortText(p.billerCode, 20) || undefined,
            crn: sanitizeShortText(p.crn, 30) || undefined,
            favourite: Boolean(p.favourite),
          },
        ];
      })
    : undefined;

  const inboxMessages = Array.isArray(obj.inboxMessages)
    ? obj.inboxMessages.slice(0, 50).flatMap((msg) => {
        if (!msg || typeof msg !== 'object') return [];
        const m = msg as Record<string, unknown>;
        const title = sanitizeShortText(m.title, 100);
        const body = sanitizeShortText(m.body, 300);
        if (!title) return [];
        return [
          {
            title,
            body,
            timestamp: sanitizeShortText(m.timestamp, 30),
            unread: Boolean(m.unread),
            category: sanitizeShortText(m.category, 24),
          },
        ];
      })
    : undefined;

  const cardlessCashCodes = Array.isArray(obj.cardlessCashCodes)
    ? obj.cardlessCashCodes.slice(0, 30).flatMap((codeItem) => {
        if (!codeItem || typeof codeItem !== 'object') return [];
        const c = codeItem as Record<string, unknown>;
        const amount = sanitizeFiniteNumber(c.amount);
        if (amount === undefined) return [];
        return [
          {
            amount,
            accountName: sanitizeShortText(c.accountName, 50) || 'Account',
            createdAt: sanitizeShortText(c.createdAt, 30),
            status: sanitizeShortText(c.status, 20) || 'Active',
          },
        ];
      })
    : undefined;

  const sentInvitations = Array.isArray(obj.sentInvitations)
    ? obj.sentInvitations
        .slice(0, 30)
        .map((inv) => sanitizeShortText(inv, 80))
        .filter(Boolean)
    : undefined;

  return {
    customerName: sanitizeShortText(obj.customerName, 80) || undefined,
    customerNumber: sanitizeShortText(obj.customerNumber, 24) || undefined,
    isLoggedIn: typeof obj.isLoggedIn === 'boolean' ? obj.isLoggedIn : undefined,
    quickBalanceVisible:
      typeof obj.quickBalanceVisible === 'boolean' ? obj.quickBalanceVisible : undefined,
    quickBalanceUpdatedAt: sanitizeShortText(obj.quickBalanceUpdatedAt, 40) || undefined,
    themeMode: sanitizeShortText(obj.themeMode, 16) || undefined,
    selectedAccountName: sanitizeShortText(obj.selectedAccountName, 60) || undefined,
    combinedBalance: sanitizeFiniteNumber(obj.combinedBalance),
    combinedAvailable: sanitizeFiniteNumber(obj.combinedAvailable),
    accounts,
    digitalCard,
    digitalCardLocked:
      typeof obj.digitalCardLocked === 'boolean'
        ? obj.digitalCardLocked
        : digitalCard?.locked,
    travelNotice: typeof obj.travelNotice === 'boolean' ? obj.travelNotice : undefined,
    payees,
    inboxMessages,
    cardlessCashCodes,
    sentInvitations,
    transactions,
  };
}

function validateMessages(raw: unknown): IncomingSupportMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const trimmed = raw.slice(-MAX_MESSAGES);
  const validated: IncomingSupportMessage[] = [];

  for (const item of trimmed) {
    if (!item || typeof item !== 'object') return null;
    const msg = item as Record<string, unknown>;
    if (msg.role !== 'user' && msg.role !== 'assistant') return null;
    if (typeof msg.content !== 'string') return null;
    const content = msg.content.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!content) return null;
    validated.push({ role: msg.role, content });
  }

  if (validated.length === 0 || validated[validated.length - 1].role !== 'user') {
    return null;
  }

  return validated;
}

function buildSystemPrompt(ctx: SanitizedBankingContext): string {
  const lines: string[] = [
    'You are St.George Virtual Support, an official in-app banking customer support assistant for St.George Bank Australia.',
    'You have full read-only access to the signed-in customer’s account profile, balances, complete transaction ledger, saved payees, inbox alerts, Digital Card settings, Cardless Cash history, and app preferences provided below.',
    'Help the customer clearly, politely, accurately, and concisely in plain Australian English using exact numbers from their account data when asked.',
    'Key features available inside this St.George app:',
    '- Accounts & Quick Balance: View balances, transaction history, spending categories, and toggle Quick Balance accounts in Services or Profile settings.',
    '- Transfers & Payments: Instant Osko PayID, BSB & Account transfers, BPAY bill payments (minimum $450.00 AUD per outgoing transfer or payment), and Pay to Mobile collection.',
    '- Digital Card: View Visa Debit card details, refreshing 24-hour Dynamic CVV, temporary card lock, online shopping toggle, international payments toggle, and daily card spend limit.',
    '- Cardless Cash: Generate a 6-digit ATM cash code ($450–$2,000 in multiples of $10; minimum withdrawal $450.00 AUD) for St.George, BankSA, Bank of Melbourne, or Westpac ATMs.',
    '- Statements of Account: View, print/save as PDF, or export CSV from Account Details -> Statements or Services -> Statements.',
    '- Overseas Travel Notification, Theme Switcher (Light/Dark/System), & Branch/ATM Locator.',
    'Security rules: Never ask for the customer’s Internet Banking password, PIN, or CVV. Never invent external phone numbers other than St.George Customer Enquiries 13 33 30 (24/7).',
    'Keep responses focused and easy to read on mobile (short paragraphs or concise bullet points, no markdown tables).',
  ];

  lines.push('\n=== CUSTOMER ACCOUNT SNAPSHOT (READ-ONLY) ===');
  if (ctx.customerName) {
    lines.push(
      `Customer: ${ctx.customerName}${
        ctx.customerNumber ? ` (Customer No: ${ctx.customerNumber})` : ''
      }`
    );
  }
  if (typeof ctx.combinedBalance === 'number') {
    lines.push(
      `Combined Balance: $${ctx.combinedBalance.toFixed(2)} AUD${
        typeof ctx.combinedAvailable === 'number'
          ? ` (Available: $${ctx.combinedAvailable.toFixed(2)} AUD)`
          : ''
      }`
    );
  }
  if (ctx.selectedAccountName) {
    lines.push(`Currently focused account: ${ctx.selectedAccountName}`);
  }
  if (typeof ctx.quickBalanceVisible === 'boolean') {
    lines.push(
      `Quick Balance: ${ctx.quickBalanceVisible ? 'Enabled' : 'Hidden'}${
        ctx.quickBalanceUpdatedAt ? ` (Updated ${ctx.quickBalanceUpdatedAt})` : ''
      }`
    );
  }
  if (ctx.themeMode) {
    lines.push(`App theme setting: ${ctx.themeMode}`);
  }
  if (typeof ctx.travelNotice === 'boolean') {
    lines.push(`Overseas Travel Notification: ${ctx.travelNotice ? 'Active' : 'Not set'}`);
  }

  const txList = ctx.transactions || [];
  const perAccountTotals = new Map<
    string,
    { inCount: number; inSum: number; outCount: number; outSum: number }
  >();
  const categoryTotals = new Map<string, { inSum: number; outSum: number; count: number }>();
  let grandInCount = 0;
  let grandInSum = 0;
  let grandOutCount = 0;
  let grandOutSum = 0;

  for (const tx of txList) {
    const accStats = perAccountTotals.get(tx.accountName) || {
      inCount: 0,
      inSum: 0,
      outCount: 0,
      outSum: 0,
    };
    if (tx.amount >= 0) {
      accStats.inCount += 1;
      accStats.inSum += tx.amount;
      grandInCount += 1;
      grandInSum += tx.amount;
    } else {
      accStats.outCount += 1;
      accStats.outSum += Math.abs(tx.amount);
      grandOutCount += 1;
      grandOutSum += Math.abs(tx.amount);
    }
    perAccountTotals.set(tx.accountName, accStats);

    const cat = tx.category || 'Other';
    const catStats = categoryTotals.get(cat) || { inSum: 0, outSum: 0, count: 0 };
    catStats.count += 1;
    if (tx.amount >= 0) catStats.inSum += tx.amount;
    else catStats.outSum += Math.abs(tx.amount);
    categoryTotals.set(cat, catStats);
  }

  if (ctx.accounts && ctx.accounts.length > 0) {
    lines.push('\nAccounts:');
    for (const acc of ctx.accounts) {
      const stats = perAccountTotals.get(acc.name);
      const statsText = stats
        ? ` | Transactions: ${stats.inCount} incoming (+$${stats.inSum.toFixed(2)}), ${
            stats.outCount
          } outgoing (-$${stats.outSum.toFixed(2)})`
        : '';
      lines.push(
        `- ${acc.name} | BSB ${acc.bsb} | Acc ${acc.accountNumber || `****${acc.accountNumberLast4}`} | Balance $${acc.balance.toFixed(
          2
        )} | Available $${acc.available.toFixed(2)}${
          acc.interestRate ? ` | Rate ${acc.interestRate}` : ''
        }${
          typeof acc.dailyLimit === 'number'
            ? ` | Daily Spend $${acc.dailySpent ?? 0}/$${acc.dailyLimit}`
            : ''
        }${
          typeof acc.quickBalanceEnabled === 'boolean'
            ? ` | Quick Balance: ${acc.quickBalanceEnabled ? 'On' : 'Off'}`
            : ''
        }${statsText}`
      );
    }
  }

  if (ctx.digitalCard) {
    lines.push('\nDigital Visa Debit Card:');
    lines.push(
      `- Card ending ${ctx.digitalCard.cardLast4} (Exp ${ctx.digitalCard.expiry}) | Status: ${
        ctx.digitalCard.locked ? 'Temporarily Locked' : 'Active / Unlocked'
      } | Daily Card Limit: $${ctx.digitalCard.dailyCardLimit} | Online Shopping: ${
        ctx.digitalCard.onlineShopping ? 'On' : 'Off'
      } | International Payments: ${
        ctx.digitalCard.internationalPayments ? 'On' : 'Off'
      } | Contactless: ${ctx.digitalCard.contactlessEnabled ? 'On' : 'Off'}`
    );
  } else if (typeof ctx.digitalCardLocked === 'boolean') {
    lines.push(
      `\nDigital Card status: ${ctx.digitalCardLocked ? 'Temporarily Locked' : 'Active / Unlocked'}`
    );
  }

  if (ctx.payees && ctx.payees.length > 0) {
    lines.push('\nSaved Payees:');
    for (const p of ctx.payees) {
      const details =
        p.type === 'bpay'
          ? `BPAY Biller ${p.billerCode || ''} CRN ${p.crn || ''}`
          : p.type === 'payid'
          ? `PayID ${p.payId || ''}`
          : `BSB ${p.bsb || ''} Acc ${p.accountNumber || ''}`;
      lines.push(`- ${p.name} (${details})${p.favourite ? ' [Favourite]' : ''}`);
    }
  }

  if (ctx.inboxMessages && ctx.inboxMessages.length > 0) {
    const unreadCount = ctx.inboxMessages.filter((m) => m.unread).length;
    lines.push(`\nInbox Messages (${unreadCount} unread of ${ctx.inboxMessages.length}):`);
    for (const m of ctx.inboxMessages) {
      lines.push(
        `- [${m.unread ? 'Unread' : 'Read'} · ${m.category} · ${m.timestamp}] ${m.title}: ${
          m.body
        }`
      );
    }
  }

  if (ctx.cardlessCashCodes && ctx.cardlessCashCodes.length > 0) {
    lines.push('\nCardless Cash History:');
    for (const c of ctx.cardlessCashCodes) {
      lines.push(`- $${c.amount.toFixed(2)} from ${c.accountName} (${c.status} · ${c.createdAt})`);
    }
  }

  if (ctx.sentInvitations && ctx.sentInvitations.length > 0) {
    lines.push(`\nFriend Invitations Sent (${ctx.sentInvitations.length}): ${ctx.sentInvitations.join(', ')}`);
  }

  if (txList.length > 0) {
    lines.push(
      `\nTransaction Totals Across All Accounts (${txList.length} records): ${grandInCount} incoming (+$${grandInSum.toFixed(
        2
      )}), ${grandOutCount} outgoing (-$${grandOutSum.toFixed(2)}), Net ${
        grandInSum - grandOutSum >= 0 ? '+' : '-'
      }$${Math.abs(grandInSum - grandOutSum).toFixed(2)}`
    );
    const catParts: string[] = [];
    for (const [cat, c] of categoryTotals.entries()) {
      catParts.push(
        `${cat} (${c.count} txs: +$${c.inSum.toFixed(2)} / -$${c.outSum.toFixed(2)})`
      );
    }
    lines.push(`Category Breakdown: ${catParts.join('; ')}`);

    lines.push('\nComplete Transaction Ledger (newest first):');
    for (const tx of txList) {
      const sign = tx.amount >= 0 ? '+' : '-';
      const extras = [
        tx.category,
        tx.subtitle,
        tx.reference ? `Ref ${tx.reference}` : '',
        tx.receiptNo ? `Receipt ${tx.receiptNo}` : '',
        tx.sentViaOsko ? 'Osko' : '',
        tx.pending ? 'Pending' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(
        `- ${tx.date} | ${tx.accountName} | ${tx.title} | ${sign}$${Math.abs(tx.amount).toFixed(
          2
        )}${extras ? ` | ${extras}` : ''}`
      );
    }
  }

  return lines.join('\n');
}

async function fetchFallbackFreeModels(apiKey: string): Promise<string[]> {
  if (cachedFreeModels && Date.now() - cachedFreeModels.fetchedAt < FREE_MODELS_CACHE_TTL_MS) {
    return cachedFreeModels.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(OPENROUTER_MODELS_URL, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{
        id?: string;
        pricing?: { prompt?: string; completion?: string };
      }>;
    };

    const models = (data.data || [])
      .filter(
        (m) =>
          typeof m.id === 'string' &&
          m.id.endsWith(':free') &&
          !m.id.includes('embedding') &&
          !m.id.includes('vision') &&
          m.pricing?.prompt === '0' &&
          m.pricing?.completion === '0'
      )
      .map((m) => m.id as string)
      .slice(0, 8);

    cachedFreeModels = { models, fetchedAt: Date.now() };
    return models;
  } catch {
    return [];
  }
}

function classifyProviderError(err: unknown): { status: number; message: string; retryable: boolean } {
  const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const statusCode =
    typeof errObj?.statusCode === 'number'
      ? errObj.statusCode
      : typeof errObj?.status === 'number'
      ? errObj.status
      : undefined;
  const rawMessage = err instanceof Error ? err.message : typeof errObj?.message === 'string' ? errObj.message : '';
  const isTimeout = err instanceof Error && err.name === 'AbortError';

  if (isTimeout) {
    return {
      status: 504,
      message: 'AI Customer Support timed out waiting for OpenRouter. Please try again.',
      retryable: true,
    };
  }

  if (statusCode === 401 || statusCode === 403 || /unauthorized|invalid.*api.*key/i.test(rawMessage)) {
    return {
      status: 502,
      message: 'The configured OpenRouter API key was rejected. Please verify OPENROUTER_API_KEY.',
      retryable: false,
    };
  }

  if (statusCode === 429 || /rate limit|too many requests/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'OpenRouter Free AI is temporarily busy (rate limit reached). Please try again in a moment.',
      retryable: true,
    };
  }

  const retryable =
    statusCode === undefined || [404, 429, 502, 503, 504].includes(statusCode);

  return {
    status: statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 502,
    message: rawMessage || 'OpenRouter AI Support encountered an issue. Please try again.',
    retryable,
  };
}

function createOpenRouterClient(apiKey: string, referer: string) {
  return createOpenRouter({
    apiKey,
    appUrl: referer,
    appName: 'St.George Bank Customer Support',
    compatibility: 'strict',
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function writeNdjson(res: ServerResponse, event: unknown) {
  res.write(`${JSON.stringify(event)}\n`);
}

function prepareSupportRequest(body: unknown, originUrl?: string):
  | { ok: false; status: number; error: string }
  | {
      ok: true;
      apiKey: string;
      referer: string;
      systemPrompt: string;
      messages: IncomingSupportMessage[];
      wantsJsonOnly: boolean;
    } {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Invalid request body.' };
  }

  const rawBody = body as Record<string, unknown>;
  const messages = validateMessages(rawBody.messages);
  if (!messages) {
    return {
      ok: false,
      status: 400,
      error: 'Please provide a valid support message to continue.',
    };
  }

  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_OPENROUTER_API_KEY') {
    return {
      ok: false,
      status: 503,
      error:
        'OpenRouter AI is not configured yet. Add OPENROUTER_API_KEY in your environment secrets to enable live customer support.',
    };
  }

  const context = sanitizeContext(rawBody.context);
  const systemPrompt = buildSystemPrompt(context);
  const referer =
    (process.env.APP_URL || '').trim() ||
    sanitizeShortText(originUrl, 200) ||
    'https://stgeorge-bank.vercel.app';

  return {
    ok: true,
    apiKey,
    referer,
    systemPrompt,
    messages,
    wantsJsonOnly: rawBody.stream === false,
  };
}

async function runStreamAttempt(params: {
  openrouter: ReturnType<typeof createOpenRouterClient>;
  modelId: string;
  systemPrompt: string;
  messages: IncomingSupportMessage[];
  onDelta: (chunk: string) => void;
}): Promise<
  | { ok: true; fullText: string; model: string }
  | { ok: false; committed: boolean; error: { status: number; message: string; retryable: boolean } }
> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let committed = false;
  let fullText = '';
  let pendingLeading = '';
  let resolvedModel = params.modelId;
  let capturedStreamError: unknown = null;

  try {
    const response = streamText({
      model: params.openrouter.chat(params.modelId),
      system: params.systemPrompt,
      messages: params.messages,
      temperature: 0.4,
      maxOutputTokens: 3000,
      maxRetries: 1,
      abortSignal: controller.signal,
      onError: ({ error }) => {
        capturedStreamError = error;
      },
    });

    for await (const part of response.stream) {
      if (part.type === 'text-delta' && part.text) {
        fullText += part.text;
        if (!committed) {
          pendingLeading += part.text;
          if (/\S/.test(pendingLeading)) {
            committed = true;
            params.onDelta(pendingLeading);
            pendingLeading = '';
          }
        } else {
          params.onDelta(part.text);
        }
      } else if (part.type === 'finish-step' && part.response?.modelId) {
        resolvedModel = part.response.modelId;
      } else if (part.type === 'error') {
        capturedStreamError = part.error;
        break;
      }
    }

    if (capturedStreamError) {
      return {
        ok: false,
        committed,
        error: classifyProviderError(capturedStreamError),
      };
    }

    const trimmed = fullText.trim();
    if (!trimmed) {
      return {
        ok: false,
        committed,
        error: {
          status: 502,
          message: 'OpenRouter returned an empty response.',
          retryable: true,
        },
      };
    }

    return { ok: true, fullText: trimmed, model: resolvedModel };
  } catch (err) {
    return {
      ok: false,
      committed,
      error: classifyProviderError(capturedStreamError ?? err),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function streamSupportChatResponse(
  body: unknown,
  res: ServerResponse,
  originUrl?: string
): Promise<void> {
  const prepared = prepareSupportRequest(body, originUrl);
  if (!prepared.ok) {
    sendJson(res, prepared.status, { error: prepared.error });
    return;
  }

  if (prepared.wantsJsonOnly) {
    const jsonResult = await handleSupportChatRequest(body, originUrl);
    sendJson(res, jsonResult.status, jsonResult.payload);
    return;
  }

  const openrouter = createOpenRouterClient(prepared.apiKey, prepared.referer);
  let headersCommitted = false;

  const ensureStreamHeaders = () => {
    if (headersCommitted) return;
    headersCommitted = true;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof (res as ServerResponse & { flushHeaders?: () => void }).flushHeaders === 'function') {
      (res as ServerResponse & { flushHeaders: () => void }).flushHeaders();
    }
  };

  const primaryAttempt = await runStreamAttempt({
    openrouter,
    modelId: PRIMARY_FREE_MODEL,
    systemPrompt: prepared.systemPrompt,
    messages: prepared.messages,
    onDelta: (chunk) => {
      ensureStreamHeaders();
      writeNdjson(res, { type: 'delta', text: chunk });
    },
  });

  if (primaryAttempt.ok) {
    ensureStreamHeaders();
    writeNdjson(res, { type: 'done', model: primaryAttempt.model });
    res.end();
    return;
  }

  if (primaryAttempt.committed) {
    writeNdjson(res, { type: 'error', error: primaryAttempt.error.message });
    res.end();
    return;
  }

  let lastError = primaryAttempt.error;

  if (primaryAttempt.error.retryable) {
    const fallbacks = await fetchFallbackFreeModels(prepared.apiKey);
    for (const fallbackModel of fallbacks.slice(0, 3)) {
      const retryAttempt = await runStreamAttempt({
        openrouter,
        modelId: fallbackModel,
        systemPrompt: prepared.systemPrompt,
        messages: prepared.messages,
        onDelta: (chunk) => {
          ensureStreamHeaders();
          writeNdjson(res, { type: 'delta', text: chunk });
        },
      });

      if (retryAttempt.ok) {
        ensureStreamHeaders();
        writeNdjson(res, { type: 'done', model: retryAttempt.model });
        res.end();
        return;
      }

      if (retryAttempt.committed) {
        writeNdjson(res, { type: 'error', error: retryAttempt.error.message });
        res.end();
        return;
      }

      lastError = retryAttempt.error;
    }
  }

  sendJson(res, lastError.status, { error: lastError.message });
}

export async function handleSupportChatRequest(
  body: unknown,
  originUrl?: string
): Promise<SupportChatResult> {
  const prepared = prepareSupportRequest(body, originUrl);
  if (!prepared.ok) {
    return { status: prepared.status, payload: { error: prepared.error } };
  }

  const openrouter = createOpenRouterClient(prepared.apiKey, prepared.referer);

  const primaryAttempt = await runStreamAttempt({
    openrouter,
    modelId: PRIMARY_FREE_MODEL,
    systemPrompt: prepared.systemPrompt,
    messages: prepared.messages,
    onDelta: () => {},
  });

  if (primaryAttempt.ok) {
    return {
      status: 200,
      payload: {
        reply: primaryAttempt.fullText,
        model: primaryAttempt.model,
      },
    };
  }

  let lastError = primaryAttempt.error;

  if (primaryAttempt.error.retryable) {
    const fallbacks = await fetchFallbackFreeModels(prepared.apiKey);
    for (const fallbackModel of fallbacks.slice(0, 3)) {
      const retryAttempt = await runStreamAttempt({
        openrouter,
        modelId: fallbackModel,
        systemPrompt: prepared.systemPrompt,
        messages: prepared.messages,
        onDelta: () => {},
      });

      if (retryAttempt.ok) {
        return {
          status: 200,
          payload: {
            reply: retryAttempt.fullText,
            model: retryAttempt.model,
          },
        };
      }

      lastError = retryAttempt.error;
    }
  }

  return {
    status: lastError.status,
    payload: {
      error: lastError.message,
    },
  };
}
