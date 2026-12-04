import React, { useState } from 'react';
import { ArrowLeft, Download, Loader2, Printer } from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { BankAccount, Transaction } from '../types/banking';
import { formatBsb } from '../utils/formatters';
import { StGeorgeWordmark } from './StGeorgeBrand';

interface StatementOfAccountViewProps {
  customerName: string;
  account: BankAccount;
  accounts?: BankAccount[];
  transactions: Transaction[];
  onSelectAccount?: (accountId: string) => void;
  onBack?: () => void;
}

function MailBarcode() {
  const heights = [18, 12, 18, 8, 16, 10, 18, 14, 10, 18, 12, 16, 8, 18, 14, 12, 18, 8, 14, 18, 10, 16, 18, 12, 8, 16, 18, 10, 14, 18, 12, 16, 10, 18];
  return (
    <svg viewBox="0 0 180 22" className="w-44 h-5 my-2" aria-hidden="true">
      {heights.map((h, i) => (
        <rect
          key={i}
          x={i * 5.2}
          y={20 - h}
          width="2.2"
          height={h}
          fill="#222222"
        />
      ))}
    </svg>
  );
}

function formatStatementMoney(val: number): string {
  return Math.abs(val).toLocaleString('en-AU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatStatementDateShort(dateStr: string): string {
  if (dateStr.startsWith('Today') || dateStr === 'Just now') return '03 DEC';
  if (dateStr.startsWith('Yesterday')) return '02 DEC';
  const parts = dateStr.split(' ');
  if (parts.length >= 2) {
    return `${parts[0].toUpperCase()} ${parts[1].slice(0, 3).toUpperCase()}`;
  }
  return dateStr.toUpperCase();
}

export function StatementOfAccountView({
  customerName,
  account,
  accounts,
  transactions,
  onSelectAccount,
  onBack,
}: StatementOfAccountViewProps) {
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();
  const [isExporting, setIsExporting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const accountTxs = transactions
    .filter((t) => t.accountId === account.id)
    .slice()
    .reverse(); // chronological oldest -> newest

  const totalCredits = accountTxs
    .filter((t) => t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);
  const totalDebits = accountTxs
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const closingBalance = account.balance;
  const openingBalance = Number((closingBalance - totalCredits + totalDebits).toFixed(2));

  let runningBalance = openingBalance;
  const rowsWithBalance = accountTxs.map((tx) => {
    runningBalance = Number((runningBalance + tx.amount).toFixed(2));
    return {
      ...tx,
      runningBalance,
    };
  });

  const handleExportCsv = () => {
    if (isExporting) return;
    setIsExporting(true);
    notifyLoading(`Generating CSV statement for ${account.name}...`);
    window.setTimeout(() => {
      try {
        const header = 'Date,Transaction Description,Details,Debit,Credit,Balance\n';
        const openingRow = `"01 NOV","OPENING BALANCE","","","",${openingBalance.toFixed(2)}\n`;
        const txRows = rowsWithBalance
          .map((t) => {
            const debit = t.amount < 0 ? Math.abs(t.amount).toFixed(2) : '';
            const credit = t.amount > 0 ? t.amount.toFixed(2) : '';
            return `"${formatStatementDateShort(t.date)}","${t.title}","${t.subtitle}",${debit},${credit},${t.runningBalance.toFixed(
              2
            )}`;
          })
          .join('\n');
        const blob = new Blob([header + openingRow + txRows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `stgeorge-statement-${account.bsb}-${account.accountNumber}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        notifySuccess(`Statement of Account CSV exported for ${account.name}.`);
      } catch {
        notifyError('Failed to export Statement of Account CSV.');
      } finally {
        setIsExporting(false);
      }
    }, 350);
  };

  const handlePrint = () => {
    if (isPrinting) return;
    setIsPrinting(true);
    notifyLoading('Preparing Statement of Account for print / PDF...');
    window.setTimeout(() => {
      try {
        if (typeof window.print !== 'function') {
          throw new Error('Print unavailable');
        }
        window.print();
        notifySuccess('Print / PDF view ready for Statement of Account.');
      } catch {
        notifyError('Unable to open browser print / PDF dialog.');
      } finally {
        setIsPrinting(false);
      }
    }, 300);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#ECEFED] dark:bg-[#0F1713] transition-colors">
      {/* Toolbar */}
      <div className="shrink-0 bg-white dark:bg-[#131C17] border-b border-[#DCDCDC] dark:border-[#24322A] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D71518] dark:text-[#FF7A7D] hover:underline px-2 py-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}
          {accounts && accounts.length > 1 && onSelectAccount ? (
            <select
              value={account.id}
              onChange={(e) => onSelectAccount(e.target.value)}
              className="text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED] bg-[#F5F6F5] dark:bg-[#1A251F] border border-[#D4D8D4] dark:border-[#2D3D34] rounded-[3px] px-2.5 py-1.5 focus:outline-none focus:border-[#74B71B]"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.bsb} {a.accountNumber})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
              Statement of Account · {account.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C2B23] dark:text-[#ECF1ED] bg-white dark:bg-[#1A251F] hover:bg-[#F5F5F5] dark:hover:bg-[#223028] disabled:opacity-60 border border-[#D0D4D0] dark:border-[#2D3D34] rounded-[3px] cursor-pointer disabled:cursor-not-allowed"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={isPrinting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3B23] hover:bg-[#072B19] dark:bg-[#18643B] dark:hover:bg-[#1E7A48] disabled:opacity-60 rounded-[3px] cursor-pointer disabled:cursor-not-allowed"
          >
            {isPrinting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Printer className="w-3.5 h-3.5" />}
            <span>{isPrinting ? 'Preparing...' : 'Print / PDF'}</span>
          </button>
        </div>
      </div>

      {/* Official St.George Statement of Account Paper Document (matches images__34__eef5d058.jpeg) */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6">
        <div className="bg-white border border-[#D4D4D4] dark:border-[#24322A] shadow-sm max-w-[780px] mx-auto p-5 sm:p-8 text-[#1A1A1A]">
          {/* Document Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div>
              <div className="font-serif text-[15px] font-bold text-[#1A1A1A]">
                Statement of Account
              </div>
              <h2 className="font-serif text-[19px] font-bold tracking-wide text-[#1A1A1A] uppercase mt-0.5">
                {account.name}
              </h2>

              <div className="mt-3">
                <MailBarcode />
                <div className="font-serif text-[11.5px] leading-snug text-[#222222] uppercase">
                  <div>MR. {customerName.toUpperCase()}</div>
                  <div>316 GEORGE ST,</div>
                  <div>SYDNEY NSW 2000</div>
                </div>
              </div>
            </div>

            <div className="sm:text-left">
              <div className="flex sm:justify-end mb-3">
                <StGeorgeWordmark />
              </div>

              <table className="text-[11px] leading-[1.45] border-collapse">
                <tbody>
                  <tr>
                    <td className="font-bold pr-4 py-0.5 align-top">Customer Enquiries</td>
                    <td className="py-0.5 tabular-nums">
                      13 33 30
                      <div className="text-[10px] text-[#444]">(24 hours, seven days)</div>
                    </td>
                  </tr>
                  <tr>
                    <td className="font-bold pr-4 py-0.5">BSB Number</td>
                    <td className="py-0.5 font-mono-num">{formatBsb(account.bsb)}</td>
                  </tr>
                  <tr>
                    <td className="font-bold pr-4 py-0.5">Account Number</td>
                    <td className="py-0.5 font-mono-num">{account.accountNumber}</td>
                  </tr>
                  <tr>
                    <td className="font-bold pr-4 py-0.5">Statement Period</td>
                    <td className="py-0.5 tabular-nums">01/11/2026 to 03/12/2026</td>
                  </tr>
                  <tr>
                    <td className="font-bold pr-4 py-0.5">Statement No.</td>
                    <td className="py-0.5 tabular-nums">2 (page 1 of 1)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 mb-1.5 font-serif text-[11.5px] uppercase text-[#222222]">
            MR. {customerName.toUpperCase()}
          </div>

          {/* Account Summary Band */}
          <div className="border-t-2 border-b-2 border-[#1A1A1A] py-2.5">
            <div className="font-serif text-[12px] font-bold mb-2">Account Summary</div>
            <div className="grid grid-cols-4 gap-2 text-[11px] font-serif">
              <div>
                <div className="font-bold">Opening Balance</div>
                <div className="mt-1 tabular-nums flex items-center justify-between pr-2">
                  <span>{formatStatementMoney(openingBalance)}</span>
                  <span className="font-sans">+</span>
                </div>
              </div>
              <div>
                <div className="font-bold">Total Credits</div>
                <div className="mt-1 tabular-nums flex items-center justify-between pr-2">
                  <span>{formatStatementMoney(totalCredits)}</span>
                  <span className="font-sans">-</span>
                </div>
              </div>
              <div>
                <div className="font-bold">Total Debits</div>
                <div className="mt-1 tabular-nums flex items-center justify-between pr-2">
                  <span>{formatStatementMoney(totalDebits)}</span>
                  <span className="font-sans">=</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">Closing Balance</div>
                <div className="mt-1 tabular-nums font-semibold">
                  {formatStatementMoney(closingBalance)}
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Details Table */}
          <div className="mt-3">
            <div className="font-serif text-[11.5px] font-bold mb-1">Transaction Details</div>
            <table className="w-full text-[11px] font-serif border-collapse">
              <thead>
                <tr className="text-left font-bold border-b border-[#CCCCCC]">
                  <th className="py-1.5 pr-2 w-16">Date</th>
                  <th className="py-1.5 pr-3">Transaction Description</th>
                  <th className="py-1.5 px-2 text-right w-20">Debit</th>
                  <th className="py-1.5 px-2 text-right w-20">Credit</th>
                  <th className="py-1.5 pl-2 text-right w-24">Balance $</th>
                </tr>
              </thead>
              <tbody className="align-top">
                <tr>
                  <td className="py-1.5 pr-2 tabular-nums">01 NOV</td>
                  <td className="py-1.5 pr-3 italic">OPENING BALANCE</td>
                  <td className="py-1.5 px-2 text-right" />
                  <td className="py-1.5 px-2 text-right" />
                  <td className="py-1.5 pl-2 text-right tabular-nums">
                    {formatStatementMoney(openingBalance)}
                  </td>
                </tr>

                {rowsWithBalance.map((tx) => {
                  const isDebit = tx.amount < 0;
                  return (
                    <tr key={tx.id} className="border-t border-[#F2F2F2]">
                      <td className="py-1.5 pr-2 tabular-nums whitespace-nowrap">
                        {formatStatementDateShort(tx.date)}
                      </td>
                      <td className="py-1.5 pr-3">
                        <div className="uppercase text-[#1A1A1A]">{tx.title}</div>
                        <div className="text-[10px] text-[#444444]">
                          {tx.subtitle}
                          {tx.reference ? ` · REF ${tx.reference}` : ''}
                        </div>
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums">
                        {isDebit ? formatStatementMoney(tx.amount) : ''}
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums">
                        {!isDebit ? formatStatementMoney(tx.amount) : ''}
                      </td>
                      <td className="py-1.5 pl-2 text-right tabular-nums">
                        {formatStatementMoney(tx.runningBalance)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
