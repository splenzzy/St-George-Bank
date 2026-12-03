import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Search,
  Send,
} from 'lucide-react';
import { BankAccount, Transaction } from '../types/banking';
import { formatBsb, formatCurrency } from '../utils/formatters';
import { PaymentDetailsScreen, PaymentReceiptData } from './PaymentReceiptViews';
import { StatementOfAccountView } from './StatementOfAccountView';

interface AccountDetailPanelProps {
  customerName: string;
  account: BankAccount;
  transactions: Transaction[];
  onPayFromAccount: (accountId: string) => void;
}

export function AccountDetailPanel({
  customerName,
  account,
  transactions,
  onPayFromAccount,
}: AccountDetailPanelProps) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'in' | 'out'>('all');
  const [copied, setCopied] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceiptData | null>(null);
  const [showStatement, setShowStatement] = useState(false);

  if (showStatement) {
    return (
      <StatementOfAccountView
        customerName={customerName}
        account={account}
        transactions={transactions}
        onBack={() => setShowStatement(false)}
      />
    );
  }

  if (selectedReceipt) {
    return <PaymentDetailsScreen receipt={selectedReceipt} onBack={() => setSelectedReceipt(null)} />;
  }

  const accountTransactions = transactions.filter((t) => t.accountId === account.id);

  const filtered = accountTransactions.filter((tx) => {
    const matchesSearch =
      !search.trim() ||
      tx.title.toLowerCase().includes(search.toLowerCase()) ||
      tx.subtitle.toLowerCase().includes(search.toLowerCase()) ||
      (tx.reference || '').toLowerCase().includes(search.toLowerCase());
    const matchesType =
      filterType === 'all' ||
      (filterType === 'in' && tx.amount > 0) ||
      (filterType === 'out' && tx.amount < 0);
    return matchesSearch && matchesType;
  });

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
    <div className="flex flex-col h-full bg-white">
      {/* Account Summary Header */}
      <div className="p-5 border-b border-[#E5E7E5] bg-gradient-to-br from-white to-[#F7FAF3]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#68AA14]">{customerName}</div>
            <h2 className="font-display text-2xl font-bold text-[#1C2B23] mt-0.5">
              {account.name}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-[#4A554F]">
              <span className="font-mono-num">BSB {formatBsb(account.bsb)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">Acc {account.accountNumber}</span>
              {account.interestRate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{account.interestRate}</span>
                </>
              )}
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs text-[#5A645F]">Current balance</div>
            <div className="font-display text-3xl font-bold text-[#1C2B23] tabular-nums">
              {formatCurrency(account.balance)}
            </div>
            <div className="text-xs text-[#5A645F] tabular-nums mt-0.5">
              {formatCurrency(account.available)} available
            </div>
          </div>
        </div>

        {/* Account Action Toolbar */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onPayFromAccount(account.id)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#D71518] hover:bg-[#B81114] rounded-[4px] transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Transfer &amp; pay</span>
          </button>

          <button
            type="button"
            onClick={handleCopyDetails}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1C2B23] bg-white hover:bg-[#F3F5F3] border border-[#D4D8D4] rounded-[4px] transition-colors cursor-pointer"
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
            onClick={() => setShowStatement(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0A3B23] bg-[#F1F6EC] hover:bg-[#E4EEDB] border border-[#C8D9B8] rounded-[4px] transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Statement of Account</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1C2B23] bg-white hover:bg-[#F3F5F3] border border-[#D4D8D4] rounded-[4px] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#5A645F]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="px-5 py-3 border-b border-[#ECECEC] flex flex-wrap items-center justify-between gap-3 bg-[#FAFAFA]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#757D78] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions, reference..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D8D8D8] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAEAEA] rounded-[4px]">
          {(['all', 'in', 'out'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                filterType === type
                  ? 'bg-white text-[#1C2B23] shadow-xs'
                  : 'text-[#5A645F] hover:text-[#1C2B23]'
              }`}
            >
              {type === 'all' ? 'All' : type === 'in' ? 'Money In' : 'Money Out'}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction History List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#ECECEC]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5A645F]">
            No transactions match your current filter.
          </div>
        ) : (
          filtered.map((tx) => {
            const isCredit = tx.amount > 0;
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() =>
                  setSelectedReceipt({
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
                className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      isCredit ? 'bg-[#68AA14]/15 text-[#3B6B08]' : 'bg-[#F3F4F3] text-[#4A554F]'
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1C2B23] truncate">{tx.title}</div>
                    <div className="text-xs text-[#5A645F] truncate mt-0.5">
                      {tx.date} · {tx.subtitle}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-sm font-semibold tabular-nums ${
                      isCredit ? 'text-[#3B6B08]' : 'text-[#1C2B23]'
                    }`}
                  >
                    {isCredit ? `+${formatCurrency(tx.amount)}` : formatCurrency(tx.amount)}
                  </div>
                  {tx.reference && (
                    <div className="text-[11px] text-[#7A827D] font-mono-num mt-0.5">
                      {tx.reference}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
