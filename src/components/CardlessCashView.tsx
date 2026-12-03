import React, { useState } from 'react';
import { Banknote, CheckCircle2, Clock } from 'lucide-react';
import { BankAccount, CardlessCashCode } from '../types/banking';
import { formatCurrency } from '../utils/formatters';

interface CardlessCashViewProps {
  accounts: BankAccount[];
  codes: CardlessCashCode[];
  onGenerateCode: (accountId: string, amount: number) => void;
  onWithdrawWithCode: (codeId: string) => void;
}

const PRESET_AMOUNTS = [20, 50, 100, 200, 300, 500];

export function CardlessCashView({
  accounts,
  codes,
  onGenerateCode,
  onWithdrawWithCode,
}: CardlessCashViewProps) {
  const transactionAccounts = accounts.filter(
    (a) => a.name === 'Complete Freedom' || a.name === 'Express Freedom' || a.available >= 20
  );
  const [accountId, setAccountId] = useState(transactionAccounts[0]?.id || accounts[0]?.id || '');
  const [amount, setAmount] = useState(100);
  const [error, setError] = useState('');

  const selectedAccount = accounts.find((a) => a.id === accountId) || accounts[0];

  const handleGenerate = () => {
    setError('');
    if (amount < 20 || amount > 500 || amount % 10 !== 0) {
      setError('Cardless Cash must be between $20 and $500 in multiples of $10.');
      return;
    }
    if (amount > selectedAccount.available) {
      setError(`Insufficient available balance in ${selectedAccount.name}.`);
      return;
    }
    onGenerateCode(accountId, amount);
  };

  return (
    <div className="p-5 space-y-5 bg-white h-full overflow-y-auto">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1C2B23]">Cardless Cash</h2>
        <p className="text-xs text-[#5A645F] mt-0.5">
          Withdraw cash at any St.George, BankSA, Bank of Melbourne, or Westpac ATM without your card.
        </p>
      </div>

      {/* Create Cash Code Card */}
      <div className="p-4 border border-[#E2E6E2] rounded-[4px] bg-[#FAFAFA] space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#3B4640] mb-1">From Account</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.bsb} {acc.accountNumber}) — {formatCurrency(acc.available)} avail
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3B4640] mb-2">
            Select Withdrawal Amount
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PRESET_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(val)}
                className={`py-2 text-sm font-semibold rounded-[4px] border transition-colors cursor-pointer tabular-nums ${
                  amount === val
                    ? 'bg-[#0A3B23] text-white border-[#0A3B23]'
                    : 'bg-white text-[#1C2B23] border-[#D4D8D4] hover:bg-[#F3F5F3]'
                }`}
              >
                ${val}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-[#D71518]/10 border border-[#D71518]/30 rounded text-xs text-[#B01013]">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#D71518] hover:bg-[#B01013] rounded-[4px] transition-colors cursor-pointer"
        >
          Get Cash Code for {formatCurrency(amount, false)}
        </button>
      </div>

      {/* Active & Past Cash Codes */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-[#5A645F] uppercase tracking-wide">
          Your Cash Codes
        </h3>
        {codes.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-[#D8D8D8] rounded-[4px] text-xs text-[#5A645F]">
            No active Cardless Cash codes yet. Generate one above to withdraw at an ATM.
          </div>
        ) : (
          codes.map((c) => {
            const acc = accounts.find((a) => a.id === c.accountId);
            return (
              <div
                key={c.id}
                className="p-4 border border-[#E2E6E2] rounded-[4px] bg-white flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-[#68AA14]" />
                    <span className="font-mono-num text-xl font-bold tracking-[0.18em] text-[#1C2B23]">
                      {c.code}
                    </span>
                  </div>
                  <div className="text-xs text-[#5A645F] mt-1">
                    {formatCurrency(c.amount, false)} from {acc?.name || 'Account'} ·{' '}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {c.createdAt}
                    </span>
                  </div>
                </div>

                {c.status === 'Active' ? (
                  <button
                    type="button"
                    onClick={() => onWithdrawWithCode(c.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] rounded-[4px] cursor-pointer"
                  >
                    Complete ATM Withdrawal
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B6B08]">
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
