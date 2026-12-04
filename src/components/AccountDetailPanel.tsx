import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  BarChart3,
  Bell,
  Building2,
  Car,
  Check,
  Coffee,
  Copy,
  CreditCard,
  Download,
  FileText,
  Info,
  List,
  Search,
  Send,
  ShoppingBag,
  Sliders,
  Zap,
} from 'lucide-react';
import { BankAccount, Transaction } from '../types/banking';
import { useBackHandler } from '../hooks/useNavigationHistory';
import { formatBsb, formatCurrency } from '../utils/formatters';
import { PaymentDetailsScreen, PaymentReceiptData } from './PaymentReceiptViews';
import { StatementOfAccountView } from './StatementOfAccountView';

type AccountSubTab = 'transactions' | 'categories' | 'details' | 'statements' | 'services';

interface AccountDetailPanelProps {
  customerName: string;
  account: BankAccount;
  transactions: Transaction[];
  onPayFromAccount: (accountId: string) => void;
  onOpenDigitalCard?: () => void;
  onOpenQuickBalanceSetup?: () => void;
  onBack?: () => void;
}

function getDateGroupLabel(dateStr: string): string {
  if (dateStr === 'Just now' || dateStr.startsWith('Today')) return 'Thu 03 Dec 2026';
  if (dateStr.startsWith('Yesterday')) return 'Wed 02 Dec 2026';
  if (dateStr.includes('01 Dec')) return 'Tue 01 Dec 2026';
  if (dateStr.includes('30 Nov')) return 'Mon 30 Nov 2026';
  if (dateStr.includes('29 Nov')) return 'Sun 29 Nov 2026';
  if (dateStr.includes('28 Nov')) return 'Sat 28 Nov 2026';
  return dateStr;
}

function getCategoryDisplay(tx: Transaction): {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  const titleLower = tx.title.toLowerCase();
  if (titleLower.includes('opal') || titleLower.includes('transport') || titleLower.includes('uber')) {
    return { label: 'Transport', Icon: Car };
  }
  switch (tx.category) {
    case 'Dining':
      return { label: 'Food & Beverage', Icon: Coffee };
    case 'Shopping':
      return { label: 'Retail & Personal', Icon: ShoppingBag };
    case 'Utilities':
      return { label: 'Utilities & Bills', Icon: Zap };
    case 'Salary':
    case 'Interest':
      return { label: 'Income & Interest', Icon: Building2 };
    case 'ATM':
      return { label: 'Cash & ATM', Icon: CreditCard };
    default:
      return { label: 'Transfers & Payments', Icon: ArrowRightLeft };
  }
}

export function AccountDetailPanel({
  customerName,
  account,
  transactions,
  onPayFromAccount,
  onOpenDigitalCard,
  onOpenQuickBalanceSetup,
  onBack,
}: AccountDetailPanelProps) {
  const [subTab, setSubTab] = useState<AccountSubTab>('transactions');
  const [search, setSearch] = useState('');
  const [showScheduled, setShowScheduled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceiptData | null>(null);

  useBackHandler('account-subtab', subTab !== 'transactions', () => setSubTab('transactions'));
  useBackHandler('account-receipt', Boolean(selectedReceipt), () => setSelectedReceipt(null));

  const accountTransactions = useMemo(
    () => transactions.filter((t) => t.accountId === account.id),
    [transactions, account.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accountTransactions;
    return accountTransactions.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.subtitle.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.reference || '').toLowerCase().includes(q)
    );
  }, [accountTransactions, search]);

  const groupedTransactions = useMemo(() => {
    const groups: { dateLabel: string; items: Transaction[] }[] = [];
    for (const tx of filtered) {
      const label = getDateGroupLabel(tx.date);
      const existing = groups.find((g) => g.dateLabel === label);
      if (existing) {
        existing.items.push(tx);
      } else {
        groups.push({ dateLabel: label, items: [tx] });
      }
    }
    return groups;
  }, [filtered]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const tx of accountTransactions) {
      const { label } = getCategoryDisplay(tx);
      const current = map.get(label) || { total: 0, count: 0 };
      map.set(label, {
        total: current.total + Math.abs(tx.amount),
        count: current.count + 1,
      });
    }
    return Array.from(map.entries())
      .map(([label, stats]) => ({ label, ...stats }))
      .sort((a, b) => b.total - a.total);
  }, [accountTransactions]);

  const maxCategoryTotal = categoryTotals[0]?.total || 1;

  if (selectedReceipt) {
    return (
      <PaymentDetailsScreen receipt={selectedReceipt} onBack={() => setSelectedReceipt(null)} />
    );
  }

  const handleCopyDetails = () => {
    navigator.clipboard?.writeText(
      `Account Name: ${customerName}\nAccount Type: ${account.name}\nBSB: ${account.bsb}\nAccount Number: ${account.accountNumber}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportCsv = () => {
    const header = 'Date,Description,Details,Category,Amount,Reference\n';
    const rows = filtered
      .map(
        (t) =>
          `"${t.date}","${t.title}","${t.subtitle}","${t.category}",${t.amount.toFixed(2)},"${
            t.reference || ''
          }"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stgeorge-${account.bsb}-${account.accountNumber}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F2F3F2]">
      {/* Top Bar matching Screenshot_20261204-003145_Google_35b7bf19.png */}
      <header className="bg-white px-3 py-2.5 flex items-center justify-between border-b border-[#E2E4E2] shrink-0">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Accounts"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#3B423D] hover:bg-black/5 rounded-full cursor-pointer lg:invisible"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <h2 className="text-[15.5px] font-medium text-[#1C2B23]">Account details</h2>
        <div className="w-9" />
      </header>

      {/* Account Balance & BSB/Account Summary */}
      <div className="bg-white px-4 pt-4 pb-3 shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[20px] font-bold text-[#1C2B23] tabular-nums leading-tight">
              {formatCurrency(account.balance)}
            </div>
            <div className="text-[12.5px] text-[#5A645F] tabular-nums mt-0.5">
              {formatCurrency(account.available)} avail
            </div>
          </div>

          <div className="text-right">
            <div className="text-[14px] font-semibold text-[#D71518] leading-tight">
              {account.name}
            </div>
            <div className="text-[13px] font-mono-num text-[#3B423D] tabular-nums mt-0.5">
              {account.bsb} {account.accountNumber}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPayFromAccount(account.id)}
          className="mt-3 text-[13px] font-medium text-[#2A85C0] hover:underline cursor-pointer"
        >
          Transfer or pay from this account
        </button>
      </div>

      {/* 5-Tab Icon Strip (Transactions · Categories · Details · Statements · Services) */}
      <div className="bg-white border-y border-[#E2E4E2] grid grid-cols-5 shrink-0">
        {(
          [
            { id: 'transactions', label: 'Transactions', Icon: List },
            { id: 'categories', label: 'Categories', Icon: BarChart3 },
            { id: 'details', label: 'Details', Icon: Info },
            { id: 'statements', label: 'Statements', Icon: FileText },
            { id: 'services', label: 'Services', Icon: Bell },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#22A3BD] text-[#22A3BD]'
                  : 'border-transparent text-[#5A625E] hover:text-[#1C2B23]'
              }`}
            >
              <Icon className="w-5 h-5 stroke-[1.75]" />
              <span className="text-[11px] font-medium whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Sub-Tab Body */}
      {subTab === 'statements' ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <StatementOfAccountView
            customerName={customerName}
            account={account}
            transactions={transactions}
          />
        </div>
      ) : subTab === 'categories' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="bg-white border border-[#D4D4D4] rounded-[3px] p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#1C2B23]">Spending &amp; Activity Categories</h3>
              <p className="text-xs text-[#5A645F] mt-0.5">
                Summary across {accountTransactions.length} recent transactions in {account.name}
              </p>
            </div>
            <div className="space-y-3">
              {categoryTotals.map((cat) => (
                <div key={cat.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C2B23]">
                      {cat.label}{' '}
                      <span className="font-normal text-[#5A645F]">({cat.count})</span>
                    </span>
                    <span className="font-semibold text-[#1C2B23] tabular-nums">
                      {formatCurrency(cat.total)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#ECECEC] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#22A3BD] rounded-full"
                      style={{ width: `${Math.round((cat.total / maxCategoryTotal) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : subTab === 'details' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="bg-white border border-[#D4D4D4] rounded-[3px] divide-y divide-[#ECECEC] text-sm">
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F]">Account Holder</span>
              <span className="font-semibold text-[#1C2B23]">{customerName}</span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F]">Account Type</span>
              <span className="font-semibold text-[#D71518]">{account.name}</span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F]">BSB Number</span>
              <span className="font-mono-num font-semibold text-[#1C2B23]">
                {formatBsb(account.bsb)}
              </span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F]">Account Number</span>
              <span className="font-mono-num font-semibold text-[#1C2B23]">
                {account.accountNumber}
              </span>
            </div>
            {account.interestRate && (
              <div className="p-4 flex justify-between gap-4">
                <span className="text-[#5A645F]">Interest Rate</span>
                <span className="font-semibold text-[#1C2B23]">{account.interestRate}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyDetails}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C2B23] bg-white hover:bg-[#F5F5F5] border border-[#D4D4D4] rounded-[3px] cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#68AA14]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#5A645F]" />
              )}
              <span>{copied ? 'Copied BSB & Account' : 'Copy BSB & Account'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C2B23] bg-white hover:bg-[#F5F5F5] border border-[#D4D4D4] rounded-[3px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5A645F]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      ) : subTab === 'services' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => onPayFromAccount(account.id)}
            className="w-full bg-white border border-[#D4D4D4] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
          >
            <Send className="w-5 h-5 text-[#D71518]" />
            <div>
              <div className="text-sm font-semibold text-[#1C2B23]">Transfer &amp; pay</div>
              <div className="text-xs text-[#5A645F]">
                Send Osko PayID, BSB &amp; Account, or BPAY from {account.name}
              </div>
            </div>
          </button>

          {onOpenDigitalCard && (
            <button
              type="button"
              onClick={onOpenDigitalCard}
              className="w-full bg-white border border-[#D4D4D4] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
            >
              <CreditCard className="w-5 h-5 text-[#0A3B23]" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23]">Digital Card &amp; Lock</div>
                <div className="text-xs text-[#5A645F]">
                  View Dynamic CVV, lock card, or manage online spend
                </div>
              </div>
            </button>
          )}

          {onOpenQuickBalanceSetup && (
            <button
              type="button"
              onClick={onOpenQuickBalanceSetup}
              className="w-full bg-white border border-[#D4D4D4] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-[#68AA14]" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23]">Quick balance setup</div>
                <div className="text-xs text-[#5A645F]">
                  Customise bar graphs and recent transactions on Home page
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSubTab('statements')}
            className="w-full bg-white border border-[#D4D4D4] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#22A3BD]" />
            <div>
              <div className="text-sm font-semibold text-[#1C2B23]">Statement of Account</div>
              <div className="text-xs text-[#5A645F]">
                View printable St.George Statement of Account or download CSV
              </div>
            </div>
          </button>
        </div>
      ) : (
        /* Default Transactions Tab matching Screenshot_20261204-003145_Google_35b7bf19.png */
        <div className="flex-1 flex flex-col min-h-0">
          {/* Centered Search Transaction History Bar */}
          <div className="bg-white border-b border-[#DCDCDC] px-4 py-2.5 flex items-center justify-center shrink-0">
            <div className="relative w-full max-w-sm flex items-center">
              <Search className="w-4 h-4 text-[#5A625E] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transaction history"
                className="w-full pl-9 pr-3 py-1.5 text-[13.5px] text-center placeholder:text-[#4A524E] bg-transparent focus:outline-none focus:bg-[#F7F8F7] rounded-[3px]"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {/* Scheduled Payments Card */}
            <div className="bg-[#F7F8F7] border border-[#D4D4D4] rounded-[2px] overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#1C2B23]">Scheduled payments</span>
                <button
                  type="button"
                  onClick={() => setShowScheduled((v) => !v)}
                  className="text-[13px] font-medium text-[#D71518] hover:underline cursor-pointer"
                >
                  {showScheduled ? 'Hide' : 'Show'}
                </button>
              </div>
              {showScheduled && (
                <div className="bg-white border-t border-[#E2E4E2] divide-y divide-[#ECECEC] text-xs">
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#1C2B23]">
                        Transfer to Incentive Saver
                      </div>
                      <div className="text-[#5A645F]">Fortnightly · Next: 15 Dec 2026</div>
                    </div>
                    <span className="font-semibold text-[#1C2B23] tabular-nums">$500.00</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#1C2B23]">Optus Billing BPAY</div>
                      <div className="text-[#5A645F]">Monthly · Next: 18 Dec 2026</div>
                    </div>
                    <span className="font-semibold text-[#1C2B23] tabular-nums">$65.00</span>
                  </div>
                </div>
              )}
            </div>

            {/* Date-Grouped Transaction Cards */}
            {groupedTransactions.length === 0 ? (
              <div className="bg-white border border-[#D4D4D4] p-8 text-center text-sm text-[#5A645F]">
                No transactions match your search.
              </div>
            ) : (
              <div className="border border-[#D4D4D4] rounded-[2px] overflow-hidden">
                {groupedTransactions.map((group) => (
                  <div key={group.dateLabel}>
                    <div className="bg-[#EAEAEA] px-3.5 py-2 text-[12.5px] font-semibold text-[#1C2B23] border-b border-[#D4D4D4]">
                      {group.dateLabel}
                    </div>
                    <div className="divide-y divide-[#E4E4E4] bg-white">
                      {group.items.map((tx) => {
                        const isCredit = tx.amount > 0;
                        const { label: catLabel, Icon } = getCategoryDisplay(tx);
                        return (
                          <button
                            key={tx.id}
                            type="button"
                            onClick={() =>
                              setSelectedReceipt({
                                direction: tx.amount > 0 ? 'incoming' : 'outgoing',
                                recipientName: tx.recipientName || tx.title,
                                amount: Math.abs(tx.amount),
                                receiptNo: tx.receiptNo || '6442314604189',
                                paymentDetailsId: tx.reference || '1724508',
                                transactionDate: tx.date,
                                sentViaOsko: tx.sentViaOsko !== false,
                                isNewPayee: tx.isNewPayee,
                                subtitle: tx.subtitle,
                              })
                            }
                            className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-3 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-7 h-7 flex items-center justify-center text-[#6A706D] shrink-0 mt-0.5">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-medium text-[#1C2B23] leading-snug">
                                  {tx.title}
                                </div>
                                <div className="text-[12px] text-[#5A645F] truncate mt-0.5">
                                  {tx.subtitle}
                                </div>
                                <div className="text-[11.5px] text-[#7A827D] mt-0.5">{catLabel}</div>
                              </div>
                            </div>

                            <div
                              className={`text-[13.5px] font-semibold tabular-nums shrink-0 ${
                                isCredit ? 'text-[#3B6B08]' : 'text-[#1C2B23]'
                              }`}
                            >
                              {isCredit
                                ? `+ ${formatCurrency(tx.amount)}`
                                : `- ${formatCurrency(Math.abs(tx.amount))}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
