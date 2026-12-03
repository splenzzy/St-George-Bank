import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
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
  const [expandedId, setExpandedId] = useState<string>(accounts[0]?.id || '');

  return (
    <div className="flex flex-col h-full bg-[#F5F6F5]">
      {/* Top Bar matching images__36__70cf9490.jpeg */}
      <header className="bg-white px-3 py-2.5 flex items-center justify-between border-b-2 border-[#74B71B]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#74B71B] hover:bg-black/5 rounded-full cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <h2 className="text-[16px] font-semibold text-[#11422A]">Quick balance setup</h2>

        <button
          type="button"
          onClick={onClose}
          className="text-[14px] text-[#5A645F] hover:text-[#1C2B23] px-2 py-1 cursor-pointer"
        >
          Cancel
        </button>
      </header>

      {/* Subtitle Bar */}
      <div className="py-4 px-4 text-center border-b border-[#E2E4E2] bg-[#F5F6F5]">
        <p className="text-[14px] font-medium text-[#2C3832]">Customise your quick balance</p>
      </div>

      {/* Accounts Accordion List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#E2E4E2]">
        {accounts.map((acc) => {
          const isExpanded = expandedId === acc.id;
          return (
            <div key={acc.id} className="bg-white">
              {/* Account Header Row */}
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? '' : acc.id)}
                className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-[15px] font-semibold text-[#D71518]">{acc.name}</div>
                  <div className="mt-1.5 text-[13px] text-[#3B4640] font-mono-num space-y-0.5">
                    <div>BSB: {acc.bsb}</div>
                    <div>Acc: {acc.accountNumber}</div>
                  </div>
                </div>
                {/* Small dark triangle caret matching images__36__70cf9490.jpeg */}
                <span
                  className={`w-0 h-0 border-x-[6px] border-x-transparent transition-transform ${
                    isExpanded
                      ? 'border-b-[7px] border-b-[#1C2B23]'
                      : 'border-t-[7px] border-t-[#1C2B23]'
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="border-t border-[#ECECEC] divide-y divide-[#ECECEC] bg-[#FAFBF9]">
                  {/* Show in Quick Balance toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A]">
                        Show on Welcome screen
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] mt-0.5">
                        Display {acc.name} balance without logging on
                      </div>
                    </div>
                    <GreenSwitch
                      checked={acc.quickBalanceEnabled}
                      onChange={() =>
                        onUpdateAccountSetting(acc.id, {
                          quickBalanceEnabled: !acc.quickBalanceEnabled,
                        })
                      }
                      label={`Include ${acc.name} in Quick balance`}
                    />
                  </div>

                  {/* Recent transactions toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A]">
                        Recent transactions
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] mt-0.5">
                        See your last 10 transactions
                      </div>
                    </div>
                    <GreenSwitch
                      checked={Boolean(acc.showRecentTransactions)}
                      onChange={() =>
                        onUpdateAccountSetting(acc.id, {
                          showRecentTransactions: !acc.showRecentTransactions,
                        })
                      }
                      label={`Recent transactions for ${acc.name}`}
                    />
                  </div>

                  {/* Show bar graph toggle */}
                  <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[14px] font-semibold text-[#11422A]">
                        Show bar graph
                      </div>
                      <div className="text-[12.5px] text-[#4A554F] mt-0.5">
                        Visualise your goals better with our simple bar graphs
                      </div>
                    </div>
                    <GreenSwitch
                      checked={acc.showBarGraph !== false}
                      onChange={() =>
                        onUpdateAccountSetting(acc.id, {
                          showBarGraph: acc.showBarGraph === false,
                        })
                      }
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
      <div className="p-4 bg-white border-t border-[#E2E4E2]">
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 text-sm font-semibold text-white bg-[#74B71B] hover:bg-[#65A315] rounded-[4px] transition-colors cursor-pointer"
        >
          Save Quick balance setup
        </button>
      </div>
    </div>
  );
}
