import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { streamText } from 'ai';
import type { ServerResponse } from 'http';

export interface IncomingSupportMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SanitizedBankingContext {
  customerName?: string;
  selectedAccountName?: string;
  combinedBalance?: number;
  accounts?: Array<{
    name: string;
    bsb: string;
    accountNumberLast4: string;
    balance: number;
    available: number;
  }>;
  digitalCardLocked?: boolean;
  travelNotice?: boolean;
  recentTransactions?: Array<{
    date: string;
    title: string;
    amount: number;
    accountName: string;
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

function sanitizeContext(raw: unknown): SanitizedBankingContext {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;

  const accounts = Array.isArray(obj.accounts)
    ? obj.accounts.slice(0, 8).flatMap((acc) => {
        if (!acc || typeof acc !== 'object') return [];
        const a = acc as Record<string, unknown>;
        const name = sanitizeShortText(a.name, 60);
        const bsb = sanitizeShortText(a.bsb, 12);
        const last4 = sanitizeShortText(a.accountNumberLast4, 6);
        const balance = typeof a.balance === 'number' && Number.isFinite(a.balance) ? a.balance : 0;
        const available =
          typeof a.available === 'number' && Number.isFinite(a.available) ? a.available : balance;
        if (!name) return [];
        return [{ name, bsb, accountNumberLast4: last4, balance, available }];
      })
    : undefined;

  const recentTransactions = Array.isArray(obj.recentTransactions)
    ? obj.recentTransactions.slice(0, 10).flatMap((tx) => {
        if (!tx || typeof tx !== 'object') return [];
        const t = tx as Record<string, unknown>;
        const title = sanitizeShortText(t.title, 80);
        const date = sanitizeShortText(t.date, 30);
        const accountName = sanitizeShortText(t.accountName, 50);
        const amount = typeof t.amount === 'number' && Number.isFinite(t.amount) ? t.amount : 0;
        if (!title) return [];
        return [{ date, title, amount, accountName }];
      })
    : undefined;

  return {
    customerName: sanitizeShortText(obj.customerName, 80) || undefined,
    selectedAccountName: sanitizeShortText(obj.selectedAccountName, 60) || undefined,
    combinedBalance:
      typeof obj.combinedBalance === 'number' && Number.isFinite(obj.combinedBalance)
        ? obj.combinedBalance
        : undefined,
    accounts,
    digitalCardLocked: typeof obj.digitalCardLocked === 'boolean' ? obj.digitalCardLocked : undefined,
    travelNotice: typeof obj.travelNotice === 'boolean' ? obj.travelNotice : undefined,
    recentTransactions,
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
    'Help the customer clearly, politely, and concisely in plain Australian English.',
    'Key features available inside this St.George app that you can guide the user to:',
    '- Accounts & Quick Balance: View balances, recent transactions, spending categories, and toggle Quick Balance accounts in Services or Profile settings.',
    '- Transfers & Payments: Instant Osko PayID, BSB & Account transfers, BPAY bill payments (minimum $450.00 AUD per outgoing transfer or payment), and Pay to Mobile collection.',
    '- Digital Card: View Visa Debit card details, refreshing 24-hour Dynamic CVV, temporary card lock, online shopping toggle, international payments toggle, and daily card spend limit.',
    '- Cardless Cash: Generate a 6-digit ATM cash code ($450–$2,000 in multiples of $10; minimum withdrawal $450.00 AUD) for St.George, BankSA, Bank of Melbourne, or Westpac ATMs.',
    '- Statements of Account: View, print/save as PDF, or export CSV from Account Details -> Statements or Services -> Statements.',
    '- Overseas Travel Notification & Branch/ATM Locator.',
    'Security rules: Never ask for the customer’s Internet Banking password, PIN, or full CVV. Never invent external phone numbers other than St.George Customer Enquiries 13 33 30 (24/7).',
    'Keep responses focused and easy to read on mobile (short paragraphs or concise bullet points, no markdown tables).',
  ];

  if (ctx.customerName) {
    lines.push(`\nCustomer profile: ${ctx.customerName}`);
  }
  if (typeof ctx.combinedBalance === 'number') {
    lines.push(`Combined total balance across accounts: $${ctx.combinedBalance.toFixed(2)} AUD`);
  }
  if (ctx.selectedAccountName) {
    lines.push(`Currently focused account: ${ctx.selectedAccountName}`);
  }
  if (ctx.accounts && ctx.accounts.length > 0) {
    lines.push('Accounts summary (read-only):');
    for (const acc of ctx.accounts) {
      lines.push(
        `- ${acc.name} (BSB ${acc.bsb}, ending ${acc.accountNumberLast4}): Balance $${acc.balance.toFixed(
          2
        )}, Available $${acc.available.toFixed(2)}`
      );
    }
  }
  if (typeof ctx.digitalCardLocked === 'boolean') {
    lines.push(`Digital Card status: ${ctx.digitalCardLocked ? 'Temporarily Locked' : 'Active / Unlocked'}`);
  }
  if (typeof ctx.travelNotice === 'boolean') {
    lines.push(`Overseas Travel Notification: ${ctx.travelNotice ? 'Active' : 'Not set'}`);
  }
  if (ctx.recentTransactions && ctx.recentTransactions.length > 0) {
    lines.push('Recent transactions:');
    for (const tx of ctx.recentTransactions) {
      const sign = tx.amount >= 0 ? '+' : '-';
      lines.push(
        `- ${tx.date} | ${tx.accountName}: ${tx.title} (${sign}$${Math.abs(tx.amount).toFixed(2)})`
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
      maxOutputTokens: 1400,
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
