import React, { useState } from 'react';
import { Banknote, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { BankAccount, CardlessCashCode } from '../types/banking';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { formatCurrency } from '../utils/formatters';

interface CardlessCashViewProps {
  accounts: BankAccount[];
  codes: CardlessCashCode[];
  onGenerateCode: (accountId: string, amount: number) => void;
  onWithdrawWithCode: (codeId: string) => void;
}

const MIN_WITHDRAWAL_AMOUNT = 450;
const MAX_WITHDRAWAL_AMOUNT = 2000;
const PRESET_AMOUNTS = [450, 500, 600, 800, 1000, 1500];

export function CardlessCashView({
  accounts,
  codes,
  onGenerateCode,
  onWithdrawWithCode,
}: CardlessCashViewProps) {
  const transactionAccounts = accounts.filter(
    (a) =>
      a.name === 'Complete Freedom' ||
      a.name === 'Express Freedom' ||
      a.available >= MIN_WITHDRAWAL_AMOUNT
  );
  const [accountId, setAccountId] = useState(transactionAccounts[0]?.id || accounts[0]?.id || '');
  const [amountStr, setAmountStr] = useState(String(MIN_WITHDRAWAL_AMOUNT));
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const { notifySuccess, notifyError } = useActionFeedback();

  const selectedAccount = accounts.find((a) => a.id === accountId) || accounts[0];
  const parsedAmount = parseFloat(amountStr);
  const displayAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;

  const handleGenerate = () => {
    if (isGenerating) return;
    setError('');
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_WITHDRAWAL_AMOUNT) {
      const msg = 'Minimum withdrawal amount is $450.00.';
      setError(msg);
      notifyError(msg);
      return;
    }
    if (parsedAmount > MAX_WITHDRAWAL_AMOUNT || parsedAmount % 10 !== 0) {
      const msg = `Cardless Cash withdrawals must be between $${MIN_WITHDRAWAL_AMOUNT} and $${MAX_WITHDRAWAL_AMOUNT.toLocaleString()} in multiples of $10.`;
      setError(msg);
      notifyError(msg);
      return;
    }
    if (parsedAmount > selectedAccount.available) {
      const msg = `Insufficient available balance in ${selectedAccount.name}.`;
      setError(msg);
      notifyError(msg);
      return;
    }
    setIsGenerating(true);
    window.setTimeout(() => {
      onGenerateCode(accountId, parsedAmount);
      setIsGenerating(false);
      notifySuccess(`Cardless Cash code generated for ${formatCurrency(parsedAmount, false)}.`);
    }, 500);
  };

  const handleWithdraw = (codeItem: CardlessCashCode) => {
    if (withdrawingId) return;
    if (codeItem.amount < MIN_WITHDRAWAL_AMOUNT) {
      const msg = 'Minimum withdrawal amount is $450.00.';
      setError(msg);
      notifyError(msg);
      return;
    }
    const acc = accounts.find((a) => a.id === codeItem.accountId);
    if (acc && codeItem.amount > acc.available) {
      const msg = `Insufficient available balance in ${acc.name} for ATM withdrawal.`;
      setError(msg);
      notifyError(msg);
      return;
    }
    setError('');
    setWithdrawingId(codeItem.id);
    window.setTimeout(() => {
      onWithdrawWithCode(codeItem.id);
      setWithdrawingId(null);
      notifySuccess(`ATM withdrawal of ${formatCurrency(codeItem.amount, false)} completed.`);
    }, 550);
  };

  return (
    <div className="p-5 space-y-5 bg-white dark:bg-[#131C17] h-full overflow-y-auto transition-colors">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Cardless Cash</h2>
        <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-0.5">
          Withdraw cash at any St.George, BankSA, Bank of Melbourne, or Westpac ATM without your card.
        </p>
      </div>

      {/* Create Cash Code Card */}
      <div className="p-4 border border-[#E2E6E2] dark:border-[#24322A] rounded-[4px] bg-[#FAFAFA] dark:bg-[#17221C] space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#3B4640] dark:text-[#C8D2CC] mb-1">From Account</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#D4D8D4] dark:border-[#2D3D34] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.bsb} {acc.accountNumber}) — {formatCurrency(acc.available)} avail
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4640] dark:text-[#C8D2CC] mb-2">
            Select Withdrawal Amount
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PRESET_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmountStr(String(val))}
                className={`py-2 text-sm font-semibold rounded-[4px] border transition-colors cursor-pointer tabular-nums ${
                  parsedAmount === val
                    ? 'bg-[#0A3B23] text-white border-[#0A3B23] dark:bg-[#68AA14] dark:border-[#68AA14]'
                    : 'bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] border-[#D4D8D4] dark:border-[#2D3D34] hover:bg-[#F3F5F3] dark:hover:bg-[#1E2B24]'
                }`}
              >
                ${val}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <label className="block text-xs font-semibold text-[#3B4640] dark:text-[#C8D2CC] mb-1">
              Or Enter Withdrawal Amount (AUD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5A645F] dark:text-[#9AA8A0]">
                $
              </span>
              <input
                type="number"
                min={MIN_WITHDRAWAL_AMOUNT}
                max={MAX_WITHDRAWAL_AMOUNT}
                step={10}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="450"
                className="w-full pl-7 pr-3 py-2 text-sm font-mono-num bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#8A948E] dark:placeholder:text-[#6E7D75] border border-[#D4D8D4] dark:border-[#2D3D34] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#5A645F] dark:text-[#9AA8A0]">
              Minimum withdrawal: $450.00 · Multiples of $10 up to $2,000
            </p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-[#D71518]/10 dark:bg-[#D71518]/20 border border-[#D71518]/30 rounded text-xs text-[#B01013] dark:text-[#FF8A8C]">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#D71518] hover:bg-[#B01013] disabled:opacity-70 rounded-[4px] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {isGenerating && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {isGenerating
              ? 'Generating Cash Code...'
              : `Get Cash Code for ${formatCurrency(displayAmount, false)}`}
          </span>
        </button>
      </div>

      {/* Active & Past Cash Codes */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[#5A645F] dark:text-[#9AA8A0] uppercase tracking-wide">
          Your Cash Codes
        </h3>
        {codes.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-[#D8D8D8] dark:border-[#2A3A31] rounded-[4px] text-xs text-[#5A645F] dark:text-[#9AA8A0]">
            No active Cardless Cash codes yet. Generate one above to withdraw at an ATM.
          </div>
        ) : (
          codes.map((c) => {
            const acc = accounts.find((a) => a.id === c.accountId);
            return (
              <div
                key={c.id}
                className="p-4 border border-[#E2E6E2] dark:border-[#24322A] rounded-[4px] bg-white dark:bg-[#17221C] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-[#68AA14] dark:text-[#89CF29]" />
                    <span className="font-mono-num text-xl font-bold tracking-[0.18em] text-[#1C2B23] dark:text-[#ECF1ED]">
                      {c.code}
                    </span>
                  </div>
                  <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-1">
                    {formatCurrency(c.amount, false)} from {acc?.name || 'Account'} ·{' '}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {c.createdAt}
                    </span>
                  </div>
                </div>

                {c.status === 'Active' ? (
                  <button
                    type="button"
                    onClick={() => handleWithdraw(c)}
                    disabled={withdrawingId === c.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] dark:bg-[#18643B] dark:hover:bg-[#1E7A48] disabled:opacity-70 rounded-[4px] cursor-pointer"
                  >
                    {withdrawingId === c.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {withdrawingId === c.id ? 'Withdrawing...' : 'Complete ATM Withdrawal'}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B6B08] dark:text-[#89CF29]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Used</span>
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
