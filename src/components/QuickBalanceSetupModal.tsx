import React, { useState } from 'react';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { BankAccount } from '../types/banking';

interface QuickBalanceSetupModalProps {
  accounts: BankAccount[];
  onUpdateAccountSetting: (
    accountId: string,
    patch: Partial<Pick<BankAccount, 'quickBalanceEnabled' | 'showRecentTransactions' | 'showBarGraph'>>
  ) => void;
  onClose: () => void;
}

function GreenSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors cursor-pointer ${
        checked ? 'bg-[#74B71B] border-[#74B71B]' : 'bg-[#D6DAD6] border-[#D6DAD6]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function QuickBalanceSetupModal({
  accounts,
  onUpdateAccountSetting,
  onClose,
}: QuickBalanceSetupModalProps) {
  const { notifySuccess, notifyLoading } = useActionFeedback();
  const [expandedId, setExpandedId] = useState<string>(accounts[0]?.id || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    if (isSaving) return;
    setIsSaving(true);
    notifyLoading('Saving Quick balance preferences...');
    window.setTimeout(() => {
      setIsSaving(false);
      notifySuccess('Quick balance preferences saved.');
      onClose();
    }, 380);
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F6F5] dark:bg-[#0F1713]">
      {/* Top Bar matching images__36__70cf9490.jpeg */}
      <header className="bg-white dark:bg-[#131C17] px-3 py-2.5 flex items-center justify-between border-b-2 border-[#74B71B]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#74B71B] hover:bg-black/5 dark:hover:bg-white/10 rounded-full cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <h2 className="text-[16px] font-semibold text-[#11422A] dark:text-[#ECF1ED]">Quick balance setup</h2>

        <button
          type="button"
          onClick={onClose}
          className="text-[14px] text-[#5A645F] dark:text-[#9AA8A0] hover:text-[#1C2B23] dark:hover:text-[#ECF1ED] px-2 py-1 cursor-pointer"
        >
          Cancel
        </button>
      </header>

      {/* Subtitle Bar */}
      <div className="py-4 px-4 text-center border-b border-[#E2E4E2] dark:border-[#24332B] bg-[#F5F6F5] dark:bg-[#0F1713]">
        <p className="text-[14px] font-medium text-[#2C3832] dark:text-[#C5D1C9]">Customise your quick balance</p>
      </div>

      {/* Accounts Accordion List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#E2E4E2] dark:divide-[#24332B]">
        {accounts.map((acc) => {
          const isExpanded = expandedId === acc.id;
          return (
            <div key={acc.id} className="bg-white dark:bg-[#131C17]">
              {/* Account Header Row */}
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? '' : acc.id)}
                className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-[#FAFAFA] dark:hover:bg-[#18231D] transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-[15px] font-semibold text-[#D71518] dark:text-[#FF6B6E]">{acc.name}</div>
                  <div className="mt-1.5 text-[13px] text-[#3B4640] dark:text-[#9AA8A0] font-mono-num space-y-0.5">
                    <div>BSB: {acc.bsb}</div>
                    <div>Acc: {acc.accountNumber}</div>
                  </div>
                </div>
                {/* Small dark triangle caret matching images__36__70cf9490.jpeg */}
                <span
                  className={`w-0 h-0 border-x-[6px] border-x-transparent transition-transform ${
                    isExpanded
                      ? 'border-b-[7px] border-b-[#1C2B23] dark:border-b-[#ECF1ED]'
                      : 'border-t-[7px] border-t-[#1C2B23] dark:border-t-[#ECF1ED]'
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="border-t border-[#ECECEC] dark:border-[#24332B] divide-y divide-[#ECECEC] dark:divide-[#24332B] bg-[#FAFBF9] dark:bg-[#17221C]">
                  {/* Show in Quick Balance toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A] dark:text-[#ECF1ED]">
                        Show on Welcome screen
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] dark:text-[#9AA8A0] mt-0.5">
                        Display {acc.name} balance without logging on
                      </div>
                    </div>
                    <GreenSwitch
                      checked={acc.quickBalanceEnabled}
                      onChange={() => {
                        const next = !acc.quickBalanceEnabled;
                        onUpdateAccountSetting(acc.id, {
                          quickBalanceEnabled: next,
                        });
                        notifySuccess(
                          `${acc.name} ${next ? 'shown' : 'hidden'} on Welcome screen.`
                        );
                      }}
                      label={`Include ${acc.name} in Quick balance`}
                    />
                  </div>

                  {/* Recent transactions toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A] dark:text-[#ECF1ED]">
                        Recent transactions
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] dark:text-[#9AA8A0] mt-0.5">
                        See your last 10 transactions
                      </div>
                    </div>
                    <GreenSwitch
                      checked={Boolean(acc.showRecentTransactions)}
                      onChange={() => {
                        const next = !acc.showRecentTransactions;
                        onUpdateAccountSetting(acc.id, {
                          showRecentTransactions: next,
                        });
                        notifySuccess(
                          `Recent transactions ${next ? 'enabled' : 'disabled'} for ${acc.name}.`
                        );
                      }}
                      label={`Recent transactions for ${acc.name}`}
                    />
                  </div>

                  {/* Show bar graph toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A] dark:text-[#ECF1ED]">
                        Show bar graph
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] dark:text-[#9AA8A0] mt-0.5">
                        Visualise your goals better with our simple bar graphs
                      </div>
                    </div>
                    <GreenSwitch
                      checked={acc.showBarGraph !== false}
                      onChange={() => {
                        const next = acc.showBarGraph === false;
                        onUpdateAccountSetting(acc.id, {
                          showBarGraph: next,
                        });
                        notifySuccess(`Bar graph ${next ? 'enabled' : 'hidden'} for ${acc.name}.`);
                      }}
                      label={`Show bar graph for ${acc.name}`}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Done footer */}
      <div className="p-4 bg-white dark:bg-[#131C17] border-t border-[#E2E4E2] dark:border-[#24332B]">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#74B71B] hover:bg-[#65A315] disabled:opacity-60 rounded-[4px] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isSaving ? 'Saving setup...' : 'Save Quick balance setup'}</span>
        </button>
      </div>
    </div>
  );
}
