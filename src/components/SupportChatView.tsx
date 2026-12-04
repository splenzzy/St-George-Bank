import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Headset,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { BankAccount, BankingState, SupportChatMessage } from '../types/banking';
import { formatTimestampNow } from '../utils/formatters';
import { StGeorgeDragonMark } from './StGeorgeBrand';

interface SupportChatViewProps {
  bankingState: BankingState;
  selectedAccount: BankAccount;
  messages: SupportChatMessage[];
  onAppendMessages: (newMessages: SupportChatMessage[]) => void;
  onClearMessages: () => void;
  onBack?: () => void;
}

const SUGGESTED_PROMPTS = [
  'Give me a full summary of all my accounts and balances.',
  'How much did I receive vs spend across my accounts last week?',
  'Who are my saved payees and recent incoming transfers?',
  'Check my Digital Card status, limits, and security messages.',
  'What are the minimum transfer and Cardless Cash limits?',
];

function renderSafeFormattedLines(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        const cleanBold = trimmed.replace(/\*\*(.+?)\*\*/g, '$1');
        return <p key={idx}>{cleanBold}</p>;
      })}
    </div>
  );
}

export function SupportChatView({
  bankingState,
  selectedAccount,
  messages,
  onAppendMessages,
  onClearMessages,
  onBack,
}: SupportChatViewProps) {
  const { notifySuccess, notifyError } = useActionFeedback();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [streamingReply, setStreamingReply] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const {
    customerName,
    customerNumber,
    isLoggedIn,
    quickBalanceVisible,
    quickBalanceUpdatedAt,
    accounts,
    transactions,
    payees,
    messages: inboxMessages,
    cardlessCashCodes,
    digitalCard,
    travelNotice = false,
    sentInvitations = [],
    themeMode = 'light',
  } = bankingState;

  const firstName = customerName.split(' ')[0] || 'there';

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingReply, isSending, errorMsg]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const buildSupportContext = () => {
    const combinedBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
    const combinedAvailable = accounts.reduce((sum, a) => sum + a.available, 0);
    const accountMap = new Map(accounts.map((a) => [a.id, a.name]));

    return {
      customerName,
      customerNumber,
      isLoggedIn,
      quickBalanceVisible,
      quickBalanceUpdatedAt,
      themeMode,
      selectedAccountName: selectedAccount?.name,
      combinedBalance: Number(combinedBalance.toFixed(2)),
      combinedAvailable: Number(combinedAvailable.toFixed(2)),
      accounts: accounts.map((a) => ({
        id: a.id,
        name: a.name,
        bsb: a.bsb,
        accountNumber: a.accountNumber,
        accountNumberLast4: a.accountNumber.slice(-4),
        balance: a.balance,
        available: a.available,
        dailyLimit: a.dailyLimit,
        dailySpent: a.dailySpent,
        interestRate: a.interestRate,
        quickBalanceEnabled: a.quickBalanceEnabled,
      })),
      digitalCard: {
        cardLast4: digitalCard.cardNumber.slice(-4),
        expiry: digitalCard.expiry,
        locked: digitalCard.locked,
        internationalPayments: digitalCard.internationalPayments,
        onlineShopping: digitalCard.onlineShopping,
        contactlessEnabled: digitalCard.contactlessEnabled,
        dailyCardLimit: digitalCard.dailyCardLimit,
      },
      travelNotice,
      payees: payees.map((p) => ({
        name: p.name,
        type: p.type,
        bsb: p.bsb,
        accountNumber: p.accountNumber,
        payId: p.payId,
        billerCode: p.billerCode,
        crn: p.crn,
        favourite: p.favourite,
      })),
      inboxMessages: inboxMessages.map((m) => ({
        title: m.title,
        body: m.body,
        timestamp: m.timestamp,
        unread: m.unread,
        category: m.category,
      })),
      cardlessCashCodes: cardlessCashCodes.map((c) => ({
        amount: c.amount,
        accountName: accountMap.get(c.accountId) || 'Account',
        createdAt: c.createdAt,
        status: c.status,
      })),
      sentInvitations,
      transactions: transactions.slice(0, 200).map((tx) => ({
        date: tx.date,
        accountName: accountMap.get(tx.accountId) || 'Account',
        title: tx.title,
        subtitle: tx.subtitle,
        category: tx.category,
        amount: tx.amount,
        reference: tx.reference,
        pending: tx.pending,
        receiptNo: tx.receiptNo,
        sentViaOsko: tx.sentViaOsko,
        recipientName: tx.recipientName,
      })),
    };
  };

  const sendPrompt = async (promptText: string, reuseExistingUserMsg = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setLastFailedPrompt(null);
    setStreamingReply('');

    const userMsg: SupportChatMessage = {
      id: `sup-u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: formatTimestampNow(),
    };

    const nextHistory = reuseExistingUserMsg ? messages : [...messages, userMsg];
    if (!reuseExistingUserMsg) {
      onAppendMessages([userMsg]);
      setInput('');
    }

    setIsSending(true);
    try {
      const requestPayload = {
        messages: nextHistory.slice(-16).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        context: buildSupportContext(),
      };

      const fetchJsonFallback = async (): Promise<{
        reply: string;
        model?: string;
      }> => {
        const jsonRes = await fetch('/api/support-chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ ...requestPayload, stream: false }),
          signal: controller.signal,
        });
        const jsonData = (await jsonRes.json().catch(() => null)) as
          | { reply?: string; model?: string; error?: string }
          | null;
        if (!jsonRes.ok || !jsonData?.reply?.trim()) {
          throw new Error(
            jsonData?.error || 'Unable to get a response from St.George AI Support right now.'
          );
        }
        return { reply: jsonData.reply.trim(), model: jsonData.model };
      };

      const response = await fetch('/api/support-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify({ ...requestPayload, stream: true }),
        signal: controller.signal,
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (!response.ok || contentType.includes('application/json')) {
        const data = (await response.json().catch(() => null)) as
          | { reply?: string; model?: string; error?: string }
          | null;

        if (!response.ok || !data?.reply?.trim()) {
          throw new Error(
            data?.error || 'Unable to get a response from St.George AI Support right now.'
          );
        }

        const assistantMsg: SupportChatMessage = {
          id: `sup-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply.trim(),
          timestamp: formatTimestampNow(),
          model: data.model,
        };
        onAppendMessages([assistantMsg]);
        return;
      }

      if (!contentType.includes('application/x-ndjson')) {
        throw new Error('St.George AI Support service is temporarily unavailable. Please try again.');
      }

      if (!response.body) {
        const fallback = await fetchJsonFallback();
        const assistantMsg: SupportChatMessage = {
          id: `sup-a-${Date.now()}`,
          role: 'assistant',
          content: fallback.reply,
          timestamp: formatTimestampNow(),
          model: fallback.model,
        };
        onAppendMessages([assistantMsg]);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let resolvedModel: string | undefined;

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line) return;
        let event: { type?: string; text?: string; model?: string; error?: string } | null = null;
        try {
          event = JSON.parse(line) as { type?: string; text?: string; model?: string; error?: string };
        } catch {
          return;
        }
        if (event.type === 'delta' && typeof event.text === 'string') {
          accumulated += event.text;
          setStreamingReply(accumulated);
        } else if (event.type === 'done' && typeof event.model === 'string') {
          resolvedModel = event.model;
        } else if (event.type === 'error') {
          throw new Error(
            event.error || 'Unable to complete response from St.George AI Support.'
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          processLine(line);
        }
      }

      if (buffer.trim()) {
        processLine(buffer);
      }

      let finalText = accumulated.trim();
      if (!finalText) {
        const fallback = await fetchJsonFallback();
        finalText = fallback.reply;
        resolvedModel = fallback.model;
      }

      const assistantMsg: SupportChatMessage = {
        id: `sup-a-${Date.now()}`,
        role: 'assistant',
        content: finalText,
        timestamp: formatTimestampNow(),
        model: resolvedModel,
      };
      setStreamingReply('');
      onAppendMessages([assistantMsg]);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach AI Customer Support. Please try again.';
      setStreamingReply('');
      setErrorMsg(msg);
      setLastFailedPrompt(trimmed);
      notifyError(msg);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(input);
    }
  };

  const handleResetChat = () => {
    if (isSending) return;
    onClearMessages();
    setStreamingReply('');
    setErrorMsg(null);
    setLastFailedPrompt(null);
    notifySuccess('Started a new customer support conversation.');
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131C17] transition-colors">
      {/* Static Support Header */}
      <header className="shrink-0 px-4 py-3 border-b border-[#E5E7E5] dark:border-[#24332B] bg-[#FAFAFA] dark:bg-[#17221C] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="hidden lg:inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#3B423D] dark:text-[#ECF1ED] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-full bg-[#0A3B23]/10 dark:bg-[#68AA14]/15 flex items-center justify-center shrink-0">
            <StGeorgeDragonMark className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[#1C2B23] dark:text-[#ECF1ED] truncate">
              St.George AI Support
            </h2>
            <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0] truncate">
              24/7 Virtual Banking Assistant · OpenRouter Free AI
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleResetChat}
            disabled={isSending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#3B4640] dark:text-[#C5D1C9] bg-white dark:bg-[#1E2B24] hover:bg-[#F0F2F0] dark:hover:bg-[#26362D] border border-[#D4D8D4] dark:border-[#2E3F35] rounded-[4px] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New chat</span>
          </button>
        )}
      </header>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
        {/* Welcome / Empty State */}
        <div className="p-4 rounded-[4px] border border-[#DCE6D0] dark:border-[#2C4233] bg-[#F7FBF1] dark:bg-[#18261C] space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0A3B23] dark:text-[#89CF29]">
            <Headset className="w-4 h-4" />
            <span>St.George Virtual Support</span>
          </div>
          <p className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
            Hi {firstName}, how can I help with your banking today?
          </p>
          <p className="text-xs text-[#4A554F] dark:text-[#A4B2AA] leading-relaxed">
            Ask about your balances, recent transactions, Osko PayID transfers, Digital Card &amp; Dynamic CVV, Statements of Account, or Cardless Cash.
          </p>
        </div>

        {messages.length === 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#5A645F] dark:text-[#9AA8A0]">
              Common support questions
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendPrompt(prompt)}
                  className="text-left px-3 py-2 text-xs font-medium bg-[#F4F6F4] dark:bg-[#1A251F] hover:bg-[#E8EDE8] dark:hover:bg-[#23322A] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#DCE0DC] dark:border-[#2B3B32] rounded-[4px] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat History */}
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] px-3.5 py-2.5 rounded-[4px] ${
                  isUser
                    ? 'bg-[#0A3B23] dark:bg-[#1B5E38] text-white'
                    : 'bg-[#F6F8F6] dark:bg-[#19251E] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#E2E6E2] dark:border-[#26352C]'
                }`}
              >
                {renderSafeFormattedLines(msg.content)}
              </div>
              <div className="mt-1 px-1 text-[11px] text-[#757D78] dark:text-[#8A9890] flex items-center gap-1.5">
                <span>{isUser ? 'You' : 'St.George Support'}</span>
                <span aria-hidden="true">·</span>
                <span>{msg.timestamp}</span>
              </div>
            </div>
          );
        })}

        {/* Live Streamed Reply */}
        {streamingReply && (
          <div className="flex flex-col items-start">
            <div className="max-w-[88%] sm:max-w-[78%] px-3.5 py-2.5 rounded-[4px] bg-[#F6F8F6] dark:bg-[#19251E] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#E2E6E2] dark:border-[#26352C]">
              {renderSafeFormattedLines(streamingReply)}
            </div>
            <div className="mt-1 px-1 text-[11px] text-[#757D78] dark:text-[#8A9890] flex items-center gap-1.5">
              <span>St.George Support</span>
              <span aria-hidden="true">·</span>
              <span>Replying...</span>
            </div>
          </div>
        )}

        {/* Loading Indicator */}
        {isSending && !streamingReply && (
          <div className="flex items-start">
            <div className="px-3.5 py-2.5 rounded-[4px] bg-[#F6F8F6] dark:bg-[#19251E] border border-[#E2E6E2] dark:border-[#26352C] text-xs font-medium text-[#4A554F] dark:text-[#C5D1C9] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#68AA14] dark:text-[#89CF29]" />
              <span>St.George Support is typing...</span>
            </div>
          </div>
        )}

        {/* Error Banner with Retry */}
        {errorMsg && (
          <div className="p-3 bg-[#FFF5F5] dark:bg-[#2A1415] border border-[#F5C6C6] dark:border-[#7A2024] rounded-[4px] text-xs text-[#B41114] dark:text-[#FCA5A5] flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {lastFailedPrompt && (
              <button
                type="button"
                onClick={() => void sendPrompt(lastFailedPrompt, true)}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-[#D71518] hover:bg-[#B01013] rounded-[3px] shrink-0 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Static Bottom Composer */}
      <form
        onSubmit={handleFormSubmit}
        className="shrink-0 p-3 sm:p-4 border-t border-[#E5E7E5] dark:border-[#24332B] bg-[#FAFAFA] dark:bg-[#17221C] space-y-2"
      >
        <div className="flex items-end gap-2">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder="Ask St.George Support a question..."
            maxLength={2000}
            className="flex-1 min-h-[44px] max-h-28 resize-none px-3 py-2.5 text-sm bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#8A948E] dark:placeholder:text-[#6E7D75] border border-[#D4D8D4] dark:border-[#2E3F35] rounded-[4px] focus:outline-none focus:border-[#68AA14] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-[#D71518] hover:bg-[#B01013] disabled:opacity-50 rounded-[4px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Send</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A645F] dark:text-[#9AA8A0]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#68AA14] dark:text-[#89CF29] shrink-0" />
            <span>Never share your PIN or password in chat.</span>
          </span>
          <span className="hidden sm:inline">24/7 Urgent Help: 13 33 30</span>
        </div>
      </form>
    </div>
  );
}
