import React, { useState } from 'react';
import { ArrowRightLeft, Building2, Receipt, Smartphone, Star, UserPlus } from 'lucide-react';
import { BankAccount, Payee } from '../types/banking';
import { useBackHandler } from '../hooks/useNavigationHistory';
import { formatBsb, formatCurrency } from '../utils/formatters';
import {
  PaymentDetailsScreen,
  PaymentReceiptData,
  PaymentSentScreen,
} from './PaymentReceiptViews';
import { PayToMobileView } from './PayToMobileView';

interface PaymentsViewProps {
  customerName: string;
  accounts: BankAccount[];
  payees: Payee[];
  initialFromAccountId?: string;
  onExecutePayment: (params: {
    mode: 'transfer' | 'pay' | 'bpay';
    fromAccountId: string;
    toAccountId?: string;
    recipientName: string;
    recipientSubtitle: string;
    amount: number;
    reference: string;
    savePayee?: boolean;
    bsb?: string;
    accountNumber?: string;
    payId?: string;
    billerCode?: string;
    crn?: string;
    receiptNo?: string;
  }) => void;
  onCollectPayToMobile: (params: {
    mobileNumber: string;
    code: string;
    amount: number;
    accountName: string;
    bsb: string;
    accountNumber: string;
  }) => void;
  onAddFavouritePayee: (payee: Omit<Payee, 'id'>) => void;
}

export function PaymentsView({
  customerName,
  accounts,
  payees,
  initialFromAccountId,
  onExecutePayment,
  onCollectPayToMobile,
  onAddFavouritePayee,
}: PaymentsViewProps) {
  const [mode, setMode] = useState<'transfer' | 'pay' | 'bpay' | 'pay-to-mobile'>('pay');
  const [fromId, setFromId] = useState(initialFromAccountId || accounts[0]?.id || '');
  const [toId, setToId] = useState(
    accounts.find((a) => a.id !== (initialFromAccountId || accounts[0]?.id))?.id || accounts[1]?.id || ''
  );

  // External pay fields
  const [payMethod, setPayMethod] = useState<'bank' | 'payid'>('bank');
  const [recipientName, setRecipientName] = useState('');
  const [bsb, setBsb] = useState('');
  const [accNum, setAccNum] = useState('');
  const [payId, setPayId] = useState('');
  const [savePayee, setSavePayee] = useState(false);

  // BPAY fields
  const [billerCode, setBillerCode] = useState('');
  const [billerName, setBillerName] = useState('');
  const [crn, setCrn] = useState('');

  const [amountStr, setAmountStr] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<PaymentReceiptData | null>(null);
  const [receiptStep, setReceiptStep] = useState<'sent' | 'details'>('sent');
  const [lastPayeeDraft, setLastPayeeDraft] = useState<Omit<Payee, 'id'> | null>(null);
  const [addedFavourite, setAddedFavourite] = useState(false);

  useBackHandler('payments-pay-to-mobile', mode === 'pay-to-mobile', () => setMode('pay'));
  useBackHandler('payments-receipt', Boolean(receipt), () => {
    setReceipt(null);
    setReceiptStep('sent');
  });
  useBackHandler('payments-receipt-details', Boolean(receipt) && receiptStep === 'details', () =>
    setReceiptStep('sent')
  );

  const fromAccount = accounts.find((a) => a.id === fromId) || accounts[0];

  const handleSelectSavedPayee = (p: Payee) => {
    if (p.type === 'bpay') {
      setMode('bpay');
      setBillerName(p.name);
      setBillerCode(p.billerCode || '');
      setCrn(p.crn || '');
    } else if (p.type === 'payid') {
      setMode('pay');
      setPayMethod('payid');
      setRecipientName(p.name);
      setPayId(p.payId || '');
    } else {
      setMode('pay');
      setPayMethod('bank');
      setRecipientName(p.name);
      setBsb(p.bsb || '');
      setAccNum(p.accountNumber || '');
    }
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const numericAmount = parseFloat(amountStr);
    if (!numericAmount || numericAmount <= 0) {
      setError('Please enter a valid payment amount greater than $0.00.');
      return;
    }
    if (numericAmount > fromAccount.available) {
      setError(`Insufficient available funds in ${fromAccount.name}.`);
      return;
    }

    const ref = reference.trim() || 'St.George Online';
    const generatedReceiptNo = `644231${Math.floor(1000000 + Math.random() * 9000000)}`;
    const generatedDetailsId = `${Math.floor(1000000 + Math.random() * 9000000)}`;
    const todayFormatted = new Date()
      .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
      .toUpperCase();

    setAddedFavourite(false);
    setReceiptStep('sent');

    if (mode === 'transfer') {
      if (fromId === toId) {
        setError('Please choose a different destination account.');
        return;
      }
      const toAcc = accounts.find((a) => a.id === toId);
      if (!toAcc) return;
      onExecutePayment({
        mode: 'transfer',
        fromAccountId: fromId,
        toAccountId: toId,
        recipientName: toAcc.name,
        recipientSubtitle: `Internal Transfer · ${toAcc.bsb} ${toAcc.accountNumber}`,
        amount: numericAmount,
        reference: ref,
        receiptNo: generatedReceiptNo,
      });
      setLastPayeeDraft(null);
      setReceipt({
        recipientName: toAcc.name,
        amount: numericAmount,
        receiptNo: generatedReceiptNo,
        paymentDetailsId: generatedDetailsId,
        transactionDate: todayFormatted,
        sentViaOsko: false,
        subtitle: `From ${fromAccount.name} (${fromAccount.bsb} ${fromAccount.accountNumber})`,
      });
    } else if (mode === 'pay') {
      if (!recipientName.trim()) {
        setError('Please enter a recipient name.');
        return;
      }
      if (payMethod === 'bank') {
        const cleanBsb = bsb.replace(/\D/g, '');
        const cleanAcc = accNum.replace(/\D/g, '');
        if (cleanBsb.length !== 6 || cleanAcc.length < 5) {
          setError('Please enter a valid 6-digit BSB and account number.');
          return;
        }
        onExecutePayment({
          mode: 'pay',
          fromAccountId: fromId,
          recipientName: recipientName.trim(),
          recipientSubtitle: `BSB ${formatBsb(cleanBsb)} · Acc ${cleanAcc}`,
          amount: numericAmount,
          reference: ref,
          savePayee,
          bsb: cleanBsb,
          accountNumber: cleanAcc,
          receiptNo: generatedReceiptNo,
        });
        setLastPayeeDraft({
          name: recipientName.trim(),
          bsb: cleanBsb,
          accountNumber: cleanAcc,
          type: 'bank',
          favourite: true,
        });
        setReceipt({
          recipientName: recipientName.trim(),
          amount: numericAmount,
          receiptNo: generatedReceiptNo,
          paymentDetailsId: generatedDetailsId,
          transactionDate: todayFormatted,
          sentViaOsko: true,
          isNewPayee: true,
          subtitle: `BSB ${formatBsb(cleanBsb)} · Acc ${cleanAcc}`,
        });
      } else {
        if (!payId.trim()) {
          setError('Please enter a valid PayID (email, mobile, or ABN).');
          return;
        }
        onExecutePayment({
          mode: 'pay',
          fromAccountId: fromId,
          recipientName: recipientName.trim(),
          recipientSubtitle: `PayID · ${payId.trim()}`,
          amount: numericAmount,
          reference: ref,
          savePayee,
          payId: payId.trim(),
          receiptNo: generatedReceiptNo,
        });
        setLastPayeeDraft({
          name: recipientName.trim(),
          payId: payId.trim(),
          type: 'payid',
          favourite: true,
        });
        setReceipt({
          recipientName: recipientName.trim(),
          amount: numericAmount,
          receiptNo: generatedReceiptNo,
          paymentDetailsId: generatedDetailsId,
          transactionDate: todayFormatted,
          sentViaOsko: true,
          isNewPayee: true,
          subtitle: `PayID · ${payId.trim()}`,
        });
      }
    } else if (mode === 'bpay') {
      if (!billerCode.trim() || !crn.trim()) {
        setError('Please enter both the BPAY Biller Code and Customer Reference Number.');
        return;
      }
      const name = billerName.trim() || `BPAY Biller ${billerCode.trim()}`;
      onExecutePayment({
        mode: 'bpay',
        fromAccountId: fromId,
        recipientName: name,
        recipientSubtitle: `BPAY Biller ${billerCode.trim()} · CRN ${crn.trim()}`,
        amount: numericAmount,
        reference: ref,
        savePayee,
        billerCode: billerCode.trim(),
        crn: crn.trim(),
        receiptNo: generatedReceiptNo,
      });
      setLastPayeeDraft({
        name,
        billerCode: billerCode.trim(),
        crn: crn.trim(),
        type: 'bpay',
        favourite: true,
      });
      setReceipt({
        recipientName: name,
        amount: numericAmount,
        receiptNo: generatedReceiptNo,
        paymentDetailsId: generatedDetailsId,
        transactionDate: todayFormatted,
        sentViaOsko: false,
        subtitle: `BPAY Biller ${billerCode.trim()} · CRN ${crn.trim()}`,
      });
    }

    setAmountStr('');
    setReference('');
  };

  if (mode === 'pay-to-mobile') {
    return (
      <PayToMobileView
        customerName={customerName}
        accounts={accounts}
        onCollectPayment={onCollectPayToMobile}
        onClose={() => setMode('pay')}
      />
    );
  }

  if (receipt) {
    if (receiptStep === 'details') {
      return (
        <PaymentDetailsScreen
          receipt={receipt}
          onBack={() => setReceiptStep('sent')}
        />
      );
    }
    return (
      <PaymentSentScreen
        receipt={receipt}
        isFavourite={addedFavourite}
        onViewDetails={() => setReceiptStep('details')}
        onAddFavourite={() => {
          if (lastPayeeDraft && !addedFavourite) {
            onAddFavouritePayee(lastPayeeDraft);
            setAddedFavourite(true);
          }
        }}
        onDone={() => {
          setReceipt(null);
          setReceiptStep('sent');
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      {/* Mode Selector stays static */}
      <div className="shrink-0 p-4 border-b border-[#E5E7E5] bg-[#FAFAFA]">
        <h2 className="font-display text-lg font-bold text-[#1C2B23]">Transfer &amp; Pay</h2>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#E7EAE7] rounded-[4px]">
          <button
            type="button"
            onClick={() => setMode('pay')}
            className={`py-2 px-2 text-xs font-semibold rounded-[3px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'pay' ? 'bg-white text-[#D71518] shadow-xs' : 'text-[#4A554F] hover:text-[#1C2B23]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Pay Someone</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('transfer')}
            className={`py-2 px-2 text-xs font-semibold rounded-[3px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'transfer' ? 'bg-white text-[#D71518] shadow-xs' : 'text-[#4A554F] hover:text-[#1C2B23]'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Between Accounts</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('bpay')}
            className={`py-2 px-2 text-xs font-semibold rounded-[3px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'bpay' ? 'bg-white text-[#D71518] shadow-xs' : 'text-[#4A554F] hover:text-[#1C2B23]'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>BPAY</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('pay-to-mobile')}
            className="py-2 px-2 text-xs font-semibold rounded-[3px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap text-[#4A554F] hover:text-[#D71518]"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Pay to Mobile</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
      {/* Saved / Favourite Payees Bar */}
      {payees.length > 0 && (
        <div className="px-4 py-3 border-b border-[#ECECEC] bg-white">
          <div className="text-xs font-semibold text-[#5A645F] mb-2 flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-[#D71518] fill-[#D71518]" />
            <span>Quick Select Saved Payees</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {payees.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectSavedPayee(p)}
                className="px-3 py-1.5 text-xs font-medium bg-[#F4F6F4] hover:bg-[#E7ECE7] border border-[#DCE0DC] rounded-[3px] text-[#1C2B23] transition-colors cursor-pointer"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Payment Form */}
      <form onSubmit={handleSubmit} className="p-4 space-y-4 flex-1">
        <div>
          <label className="block text-xs font-semibold text-[#3B4640] mb-1">From Account</label>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.bsb} {acc.accountNumber}) — {formatCurrency(acc.available)} avail
              </option>
            ))}
          </select>
        </div>

        {mode === 'transfer' && (
          <div>
            <label className="block text-xs font-semibold text-[#3B4640] mb-1">To Account</label>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.bsb} {acc.accountNumber}) — {formatCurrency(acc.balance)}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'pay' && (
          <div className="space-y-3">
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                <input
                  type="radio"
                  checked={payMethod === 'bank'}
                  onChange={() => setPayMethod('bank')}
                  className="accent-[#0A3B23]"
                />
                <span>BSB &amp; Account</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                <input
                  type="radio"
                  checked={payMethod === 'payid'}
                  onChange={() => setPayMethod('payid')}
                  className="accent-[#0A3B23]"
                />
                <span>PayID (Osko Instant)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                Recipient Account Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="w-full px-3 py-2 text-sm border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
              />
            </div>

            {payMethod === 'bank' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3B4640] mb-1">BSB</label>
                  <input
                    type="text"
                    maxLength={7}
                    value={bsb}
                    onChange={(e) => setBsb(e.target.value)}
                    placeholder="112879"
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={accNum}
                    onChange={(e) => setAccNum(e.target.value)}
                    placeholder="482910442"
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                  PayID (Mobile, Email, or ABN)
                </label>
                <input
                  type="text"
                  value={payId}
                  onChange={(e) => setPayId(e.target.value)}
                  placeholder="name@example.com.au or 0412 345 678"
                  className="w-full px-3 py-2 text-sm border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
                />
              </div>
            )}
          </div>
        )}

        {mode === 'bpay' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                  Biller Code
                </label>
                <input
                  type="text"
                  value={billerCode}
                  onChange={(e) => setBillerCode(e.target.value)}
                  placeholder="14951"
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                  Biller Name (Optional)
                </label>
                <input
                  type="text"
                  value={billerName}
                  onChange={(e) => setBillerName(e.target.value)}
                  placeholder="Sydney Water"
                  className="w-full px-3 py-2 text-sm border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3B4640] mb-1">
                Customer Reference Number (CRN)
              </label>
              <input
                type="text"
                value={crn}
                onChange={(e) => setCrn(e.target.value)}
                placeholder="7740192831"
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#3B4640] mb-1">Amount (AUD)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5A645F]">
                $
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full pl-7 pr-3 py-2 text-sm font-mono-num border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3B4640] mb-1">
              Description / Reference
            </label>
            <input
              type="text"
              maxLength={35}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. Dinner split"
              className="w-full px-3 py-2 text-sm border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
            />
          </div>
        </div>

        {mode !== 'transfer' && (
          <label className="inline-flex items-center gap-2 text-xs text-[#3B4640] cursor-pointer">
            <input
              type="checkbox"
              checked={savePayee}
              onChange={(e) => setSavePayee(e.target.checked)}
              className="accent-[#0A3B23]"
            />
            <span>Save recipient to my address book</span>
          </label>
        )}

        {error && (
          <div className="p-3 bg-[#D71518]/10 border border-[#D71518]/30 rounded-[4px] text-xs font-medium text-[#B01013]">
            {error}
          </div>
        )}

        <div className="pt-2 flex items-center justify-between gap-3">
          <div className="text-xs text-[#5A645F] inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#68AA14]" />
            <span>Osko &amp; BPAY enabled</span>
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#D71518] hover:bg-[#B01013] rounded-[4px] shadow-xs active:scale-[0.98] transition-all cursor-pointer"
          >
            Pay Now
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}
