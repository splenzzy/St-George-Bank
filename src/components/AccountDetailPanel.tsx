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
  Headset,
  Info,
  List,
  Loader2,
  Search,
  Send,
  ShoppingBag,
  Sliders,
  Zap,
} from 'lucide-react';
import { BankAccount, Transaction } from '../types/banking';
import { useActionFeedback } from '../hooks/useActionFeedback';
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
  onOpenSupport?: () => void;
  onBack?: () => void;
}

function getDateGroupLabel(dateStr: string): string {
  if (dateStr === 'Just now' || dateStr.startsWith('Today')) return 'Thu 03 Dec 2026';
  if (dateStr.startsWith('Yesterday')) return 'Wed 02 Dec 2026';
  const match = dateStr.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (match) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthIdx = months.findIndex((m) => m.toLowerCase() === match[2].toLowerCase());
    if (monthIdx >= 0) {
      const dt = new Date(Number(match[3]), monthIdx, Number(match[1]));
      if (!Number.isNaN(dt.getTime())) {
        return `${days[dt.getDay()]} ${String(Number(match[1])).padStart(2, '0')} ${months[monthIdx]} ${match[3]}`;
      }
    }
  }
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
  onOpenSupport,
  onBack,
}: AccountDetailPanelProps) {
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();
  const [subTab, setSubTab] = useState<AccountSubTab>('transactions');
  const [search, setSearch] = useState('');
  const [showScheduled, setShowScheduled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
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

  const handleCopyDetails = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(
        `Account Name: ${customerName}\nAccount Type: ${account.name}\nBSB: ${account.bsb}\nAccount Number: ${account.accountNumber}`
      );
      setCopied(true);
      notifySuccess('BSB and account details copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notifyError('Unable to copy account details to clipboard.');
    }
  };

  const handleExportCsv = () => {
    if (isExporting) return;
    if (filtered.length === 0) {
      notifyError('No transactions available to export.');
      return;
    }
    setIsExporting(true);
    notifyLoading('Preparing CSV export...');
    window.setTimeout(() => {
      try {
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
        notifySuccess(`Exported ${filtered.length} transactions to CSV.`);
      } catch {
        notifyError('Failed to export transaction CSV. Please try again.');
      } finally {
        setIsExporting(false);
      }
    }, 350);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F2F3F2] dark:bg-[#0F1713]">
      {/* Top Bar matching Screenshot_20261204-003145_Google_35b7bf19.png */}
      <header className="bg-white dark:bg-[#131C17] px-3 py-2.5 flex items-center justify-between border-b border-[#E2E4E2] dark:border-[#24332B] shrink-0">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Accounts"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#3B423D] dark:text-[#ECF1ED] hover:bg-black/5 dark:hover:bg-white/10 rounded-full cursor-pointer lg:invisible"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <h2 className="text-[15.5px] font-medium text-[#1C2B23] dark:text-[#ECF1ED]">Account details</h2>
        <div className="w-9" />
      </header>

      {/* Account Balance & BSB/Account Summary */}
      <div className="bg-white dark:bg-[#131C17] px-4 pt-4 pb-3 shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[20px] font-bold text-[#1C2B23] dark:text-[#ECF1ED] tabular-nums leading-tight">
              {formatCurrency(account.balance)}
            </div>
            <div className="text-[12.5px] text-[#5A645F] dark:text-[#9AA8A0] tabular-nums mt-0.5">
              {formatCurrency(account.available)} avail
            </div>
          </div>

          <div className="text-right">
            <div className="text-[14px] font-semibold text-[#D71518] dark:text-[#FF6B6E] leading-tight">
              {account.name}
            </div>
            <div className="text-[13px] font-mono-num text-[#3B423D] dark:text-[#C5D1C9] tabular-nums mt-0.5">
              {account.bsb} {account.accountNumber}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPayFromAccount(account.id)}
          className="mt-3 text-[13px] font-medium text-[#2A85C0] dark:text-[#5CB6ED] hover:underline cursor-pointer"
        >
          Transfer or pay from this account
        </button>
      </div>

      {/* 5-Tab Icon Strip (Transactions · Categories · Details · Statements · Services) */}
      <div className="bg-white dark:bg-[#131C17] border-y border-[#E2E4E2] dark:border-[#24332B] grid grid-cols-5 shrink-0">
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
                  : 'border-transparent text-[#5A625E] dark:text-[#9AA8A0] hover:text-[#1C2B23] dark:hover:text-[#ECF1ED]'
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
          <div className="bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Spending &amp; Activity Categories</h3>
              <p className="text-xs text-[#5A645F] dark:text-[#9AA8A0] mt-0.5">
                Summary across {accountTransactions.length} recent transactions in {account.name}
              </p>
            </div>
            <div className="space-y-3">
              {categoryTotals.map((cat) => (
                <div key={cat.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
                      {cat.label}{' '}
                      <span className="font-normal text-[#5A645F] dark:text-[#9AA8A0]">({cat.count})</span>
                    </span>
                    <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED] tabular-nums">
                      {formatCurrency(cat.total)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#ECECEC] dark:bg-[#24332B] rounded-full overflow-hidden">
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
          <div className="bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] divide-y divide-[#ECECEC] dark:divide-[#24332B] text-sm">
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">Account Holder</span>
              <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">{customerName}</span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">Account Type</span>
              <span className="font-semibold text-[#D71518] dark:text-[#FF6B6E]">{account.name}</span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">BSB Number</span>
              <span className="font-mono-num font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
                {formatBsb(account.bsb)}
              </span>
            </div>
            <div className="p-4 flex justify-between gap-4">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">Account Number</span>
              <span className="font-mono-num font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
                {account.accountNumber}
              </span>
            </div>
            {account.interestRate && (
              <div className="p-4 flex justify-between gap-4">
                <span className="text-[#5A645F] dark:text-[#9AA8A0]">Interest Rate</span>
                <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">{account.interestRate}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyDetails}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED] bg-white dark:bg-[#17221C] hover:bg-[#F5F5F5] dark:hover:bg-[#1E2C24] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#68AA14] dark:text-[#89CF29]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#5A645F] dark:text-[#9AA8A0]" />
              )}
              <span>{copied ? 'Copied BSB & Account' : 'Copy BSB & Account'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED] bg-white dark:bg-[#17221C] hover:bg-[#F5F5F5] dark:hover:bg-[#1E2C24] disabled:opacity-60 border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] cursor-pointer disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5A645F] dark:text-[#9AA8A0]" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#5A645F] dark:text-[#9AA8A0]" />
              )}
              <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          </div>
        </div>
      ) : subTab === 'services' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => onPayFromAccount(account.id)}
            className="w-full bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1E2C24] cursor-pointer"
          >
            <Send className="w-5 h-5 text-[#D71518]" />
            <div>
              <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Transfer &amp; pay</div>
              <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
                Send Osko PayID, BSB &amp; Account, or BPAY from {account.name}
              </div>
            </div>
          </button>

          {onOpenDigitalCard && (
            <button
              type="button"
              onClick={onOpenDigitalCard}
              className="w-full bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1E2C24] cursor-pointer"
            >
              <CreditCard className="w-5 h-5 text-[#0A3B23] dark:text-[#89CF29]" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Digital Card &amp; Lock</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
                  View Dynamic CVV, lock card, or manage online spend
                </div>
              </div>
            </button>
          )}

          {onOpenQuickBalanceSetup && (
            <button
              type="button"
              onClick={onOpenQuickBalanceSetup}
              className="w-full bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1E2C24] cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-[#68AA14] dark:text-[#89CF29]" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Quick balance setup</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
                  Customise bar graphs and recent transactions on Home page
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSubTab('statements')}
            className="w-full bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1E2C24] cursor-pointer"
          >
            <FileText className="w-5 h-5 text-[#22A3BD]" />
            <div>
              <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Statement of Account</div>
              <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
                View printable St.George Statement of Account or download CSV
              </div>
            </div>
          </button>

          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="w-full bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[3px] p-4 flex items-center gap-3 text-left hover:bg-[#FAFAFA] dark:hover:bg-[#1E2C24] cursor-pointer"
            >
              <Headset className="w-5 h-5 text-[#0A3B23] dark:text-[#89CF29]" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">AI Customer Support</div>
                <div className="text-xs text-[#5A645F] dark:text-[#9AA8A0]">
                  Ask questions about this account, cards, or transfers
                </div>
              </div>
            </button>
          )}
        </div>
      ) : (
        /* Default Transactions Tab matching Screenshot_20261204-003145_Google_35b7bf19.png */
        <div className="flex-1 flex flex-col min-h-0">
          {/* Centered Search Transaction History Bar */}
          <div className="bg-white dark:bg-[#131C17] border-b border-[#DCDCDC] dark:border-[#24332B] px-4 py-2.5 flex items-center justify-center shrink-0">
            <div className="relative w-full max-w-sm flex items-center">
              <Search className="w-4 h-4 text-[#5A625E] dark:text-[#9AA8A0] absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transaction history"
                className="w-full pl-9 pr-3 py-1.5 text-[13.5px] text-center text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#4A524E] dark:placeholder:text-[#8A9890] bg-transparent focus:outline-none focus:bg-[#F7F8F7] dark:focus:bg-[#1A2620] rounded-[3px]"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {/* Scheduled Payments Card */}
            <div className="bg-[#F7F8F7] dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] rounded-[2px] overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#1C2B23] dark:text-[#ECF1ED]">Scheduled payments</span>
                <button
                  type="button"
                  onClick={() => setShowScheduled((v) => !v)}
                  className="text-[13px] font-medium text-[#D71518] dark:text-[#FF6B6E] hover:underline cursor-pointer"
                >
                  {showScheduled ? 'Hide' : 'Show'}
                </button>
              </div>
              {showScheduled && (
                <div className="bg-white dark:bg-[#131C17] border-t border-[#E2E4E2] dark:border-[#24332B] divide-y divide-[#ECECEC] dark:divide-[#24332B] text-xs">
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
                        Transfer to Incentive Saver
                      </div>
                      <div className="text-[#5A645F] dark:text-[#9AA8A0]">Fortnightly · Next: 15 Dec 2026</div>
                    </div>
                    <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED] tabular-nums">$500.00</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">Optus Billing BPAY</div>
                      <div className="text-[#5A645F] dark:text-[#9AA8A0]">Monthly · Next: 18 Dec 2026</div>
                    </div>
                    <span className="font-semibold text-[#1C2B23] dark:text-[#ECF1ED] tabular-nums">$65.00</span>
                  </div>
                </div>
              )}
            </div>

            {/* Date-Grouped Transaction Cards */}
            {groupedTransactions.length === 0 ? (
              <div className="bg-white dark:bg-[#17221C] border border-[#D4D4D4] dark:border-[#26352C] p-8 text-center text-sm text-[#5A645F] dark:text-[#9AA8A0]">
                No transactions match your search.
              </div>
            ) : (
              <div className="border border-[#D4D4D4] dark:border-[#26352C] rounded-[2px] overflow-hidden">
                {groupedTransactions.map((group) => (
                  <div key={group.dateLabel}>
                    <div className="bg-[#EAEAEA] dark:bg-[#1B2821] px-3.5 py-2 text-[12.5px] font-semibold text-[#1C2B23] dark:text-[#ECF1ED] border-b border-[#D4D4D4] dark:border-[#26352C]">
                      {group.dateLabel}
                    </div>
                    <div className="divide-y divide-[#E4E4E4] dark:divide-[#24332B] bg-white dark:bg-[#131C17]">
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
                            className="w-full text-left px-3.5 py-3 flex items-start justify-between gap-3 hover:bg-[#FAFAFA] dark:hover:bg-[#18231D] transition-colors cursor-pointer"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-7 h-7 flex items-center justify-center text-[#6A706D] dark:text-[#9AA8A0] shrink-0 mt-0.5">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-medium text-[#1C2B23] dark:text-[#ECF1ED] leading-snug">
                                  {tx.title}
                                </div>
                                <div className="text-[12px] text-[#5A645F] dark:text-[#9AA8A0] truncate mt-0.5">
                                  {tx.subtitle}
                                </div>
                                <div className="text-[11.5px] text-[#7A827D] dark:text-[#7D8C83] mt-0.5">{catLabel}</div>
                              </div>
                            </div>

                            <div
                              className={`text-[13.5px] font-semibold tabular-nums shrink-0 ${
                                isCredit ? 'text-[#3B6B08] dark:text-[#89CF29]' : 'text-[#1C2B23] dark:text-[#ECF1ED]'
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
