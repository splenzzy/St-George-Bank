import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { BankAccount } from '../types/banking';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { useBackHandler } from '../hooks/useNavigationHistory';
import { formatCurrency, formatTimestampNow } from '../utils/formatters';
import { PaymentDetailsScreen } from './PaymentReceiptViews';
import { StGeorgeDragonMark } from './StGeorgeBrand';

interface PayToMobileViewProps {
  customerName: string;
  accounts: BankAccount[];
  onCollectPayment: (params: {
    mobileNumber: string;
    code: string;
    amount: number;
    accountName: string;
    bsb: string;
    accountNumber: string;
  }) => void;
  onClose: () => void;
}

export function PayToMobileView({
  customerName,
  accounts,
  onCollectPayment,
  onClose,
}: PayToMobileViewProps) {
  const primary = accounts[0];
  const [mobileNumber, setMobileNumber] = useState('');
  const [code, setCode] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [accountName, setAccountName] = useState(customerName);
  const [bsb, setBsb] = useState(primary?.bsb || '112879');
  const [accountNumber, setAccountNumber] = useState(primary?.accountNumber || '417277531');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [collectedReceipt, setCollectedReceipt] = useState<{
    amount: number;
    bsb: string;
    accountNumber: string;
    code: string;
    mobileNumber: string;
    receiptNo: string;
    transactionDate: string;
  } | null>(null);
  const [showFullReceipt, setShowFullReceipt] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const { notifySuccess, notifyError } = useActionFeedback();

  useBackHandler('ptm-collected', Boolean(collectedReceipt), () => {
    setCollectedReceipt(null);
    setShowFullReceipt(false);
  });
  useBackHandler('ptm-full-receipt', Boolean(collectedReceipt) && showFullReceipt, () =>
    setShowFullReceipt(false)
  );

  const handleUseDemoCode = () => {
    setMobileNumber('0412 345 678');
    setCode('849201');
    setAmountStr('250.00');
    setAccountName(customerName);
    setBsb(primary?.bsb || '112879');
    setAccountNumber(primary?.accountNumber || '417277531');
    setAcceptedTerms(true);
    setError('');
  };

  const failWith = (message: string) => {
    setError(message);
    notifyError(message);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCollecting) return;
    setError('');
    const amt = parseFloat(amountStr);
    if (!mobileNumber.trim() || !code.trim()) {
      failWith('Please enter your Mobile Number and Collection Code.');
      return;
    }
    if (!amt || amt <= 0) {
      failWith('Please enter the exact payment amount.');
      return;
    }
    if (!accountName.trim() || bsb.replace(/\D/g, '').length !== 6 || accountNumber.replace(/\D/g, '').length < 5) {
      failWith('Please enter a valid Account Name, 6-digit BSB, and Account Number.');
      return;
    }
    if (!acceptedTerms) {
      failWith('Please accept the Terms and Conditions to collect your payment.');
      return;
    }

    setIsCollecting(true);
    window.setTimeout(() => {
      const cleanBsb = bsb.replace(/\D/g, '');
      const cleanAcc = accountNumber.replace(/\D/g, '');
      onCollectPayment({
        mobileNumber: mobileNumber.trim(),
        code: code.trim(),
        amount: amt,
        accountName: accountName.trim(),
        bsb: cleanBsb,
        accountNumber: cleanAcc,
      });

      const generatedReceiptNo = `644231${Math.floor(1000000 + Math.random() * 9000000)}`;
      setCollectedReceipt({
        amount: amt,
        bsb: cleanBsb,
        accountNumber: cleanAcc,
        code: code.trim(),
        mobileNumber: mobileNumber.trim(),
        receiptNo: generatedReceiptNo,
        transactionDate: formatTimestampNow(),
      });
      setIsCollecting(false);
      notifySuccess(`Collected ${formatCurrency(amt)} into BSB ${cleanBsb} · Acc ${cleanAcc}.`);
    }, 550);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131C17] transition-colors">
      {/* Red St.George Top Header Bar matching images__35__94e3ac94.jpeg */}
      <header className="bg-[#C8102E] px-4 py-2.5 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-1.5 select-none">
          <div className="bg-white/95 rounded p-0.5">
            <StGeorgeDragonMark className="w-6 h-6" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display font-bold text-[19px] tracking-tight text-white">
              st.george
            </span>
            <svg viewBox="0 0 60 8" className="w-7 h-1.5 -mt-0.5" fill="none" aria-hidden="true">
              <path d="M2 5.5C15 2.5 36 2 58 3.5" stroke="#FDB913" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 text-xs font-semibold text-[#C8102E] bg-white hover:bg-[#F7F7F7] rounded-[3px] shadow-xs cursor-pointer"
        >
          Close
        </button>
      </header>

      {collectedReceipt && showFullReceipt ? (
        <div className="flex-1 min-h-0">
          <PaymentDetailsScreen
            receipt={{
              direction: 'incoming',
              recipientName: `Pay to Mobile (${collectedReceipt.mobileNumber})`,
              amount: collectedReceipt.amount,
              receiptNo: collectedReceipt.receiptNo,
              paymentDetailsId: `PTM-${collectedReceipt.code}`,
              transactionDate: collectedReceipt.transactionDate,
              sentViaOsko: true,
              subtitle: `Collection Code ${collectedReceipt.code} · BSB ${collectedReceipt.bsb}`,
            }}
            onBack={() => setShowFullReceipt(false)}
          />
        </div>
      ) : collectedReceipt ? (
        <div className="p-6 flex flex-col items-center justify-center text-center flex-1">
          <div className="w-14 h-14 rounded-full bg-[#0C7D26] flex items-center justify-center text-white mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="font-display text-xl font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Payment Collected</h3>
          <p className="text-sm text-[#5A645F] dark:text-[#9AA8A0] mt-1">
            {formatCurrency(collectedReceipt.amount)} has been deposited into your account.
          </p>
          <div className="mt-4 w-full max-w-sm bg-[#F6F8F6] dark:bg-[#17221C] border border-[#E2E6E2] dark:border-[#24322A] rounded-[4px] p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">Collection Code</span>
              <span className="font-mono-num font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">{collectedReceipt.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A645F] dark:text-[#9AA8A0]">Deposited To</span>
              <span className="font-mono-num font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
                BSB {collectedReceipt.bsb} · Acc {collectedReceipt.accountNumber}
              </span>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowFullReceipt(true)}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#DF1B22] hover:bg-[#C6161C] rounded-[4px] cursor-pointer"
            >
              View Receipt
            </button>
            <button
              type="button"
              onClick={() => {
                setCollectedReceipt(null);
                setShowFullReceipt(false);
                setMobileNumber('');
                setCode('');
                setAmountStr('');
              }}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#74B71B] hover:bg-[#65A315] rounded-[4px] cursor-pointer"
            >
              Collect Another Payment
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="p-5 sm:p-6 max-w-xl mx-auto w-full space-y-5">
          {/* Pay to mobile wordmark */}
          <div className="text-center">
            <div className="inline-flex items-baseline gap-1 select-none">
              <span className="text-[30px] font-extrabold italic tracking-tight text-[#D71518] dark:text-[#FF5A5E]">
                Pay
              </span>
              <span className="text-[19px] font-bold italic text-[#8D9390] dark:text-[#9AA8A0]">to mobile</span>
            </div>
            <h2 className="mt-2 text-sm font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Collect your Payment</h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A554F] dark:text-[#9AA8A0]">
            <p className="flex-1 min-w-[220px]">
              To collect your payment, please enter your Mobile Number and Collection Code along with the exact payment amount.
            </p>
            <button
              type="button"
              onClick={handleUseDemoCode}
              className="px-2.5 py-1 text-[11px] font-semibold text-[#0A3B23] dark:text-[#A3E635] bg-[#EEF5E6] dark:bg-[#1D2D23] hover:bg-[#E1EDD3] dark:hover:bg-[#253A2D] border border-[#C9DEC0] dark:border-[#324D3C] rounded-[3px] whitespace-nowrap cursor-pointer"
            >
              Fill sample code ($250)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Collection details box */}
            <fieldset className="border border-[#D8DCD8] dark:border-[#2A3A31] rounded-[4px] p-4 space-y-3 bg-white dark:bg-[#17221C]">
              <legend className="px-1.5 text-xs font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Collection details</legend>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  Your Mobile Number <span className="text-[#D71518]">*</span>
                </label>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="0412 345 678"
                  className="sm:col-span-2 px-3 py-2 text-sm bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#8A948E] dark:placeholder:text-[#6E7D75] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  Code <span className="text-[#D71518]">*</span>
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="6-digit code"
                  className="sm:col-span-2 px-3 py-2 text-sm font-mono-num bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#8A948E] dark:placeholder:text-[#6E7D75] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  Amount <span className="text-[#D71518]">*</span>
                </label>
                <div className="sm:col-span-2 relative flex items-center">
                  <span className="mr-1.5 text-sm font-semibold text-[#3B4640] dark:text-[#C8D2CC]">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm font-mono-num bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] placeholder:text-[#8A948E] dark:placeholder:text-[#6E7D75] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                  />
                </div>
              </div>
            </fieldset>

            <p className="text-xs text-[#4A554F] dark:text-[#9AA8A0]">
              In order for us to transfer funds to you, please provide your bank account details.
            </p>

            {/* Account details box */}
            <fieldset className="border border-[#D8DCD8] dark:border-[#2A3A31] rounded-[4px] p-4 space-y-3 bg-white dark:bg-[#17221C]">
              <legend className="px-1.5 text-xs font-bold text-[#1C2B23] dark:text-[#ECF1ED]">Account details</legend>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  Account Name <span className="text-[#D71518]">*</span>
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  BSB <span className="text-[#D71518]">*</span>
                </label>
                <input
                  type="text"
                  maxLength={7}
                  value={bsb}
                  onChange={(e) => setBsb(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm font-mono-num bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2">
                <label className="text-xs font-medium text-[#3B4640] dark:text-[#C8D2CC]">
                  Account Number <span className="text-[#D71518]">*</span>
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-sm font-mono-num bg-white dark:bg-[#131C17] text-[#1C2B23] dark:text-[#ECF1ED] border border-[#CCCCCC] dark:border-[#2D3D34] rounded-[2px] focus:outline-none focus:border-[#74B71B]"
                />
              </div>

              <p className="text-[11px] text-[#5A645F] dark:text-[#9AA8A0] leading-snug pt-1">
                We only use the BSB and account number to process payments. Please make sure the BSB and account numbers you provide us with are correct.
              </p>
            </fieldset>

            <label className="flex items-start gap-2 text-xs text-[#3B4640] dark:text-[#C8D2CC] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[#74B71B]"
              />
              <span>
                I have read and accept the{' '}
                <span className="text-[#1A5FB4] dark:text-[#6EB2FF] underline">Terms and Conditions</span> of obtaining a payment through Pay to Mobile.
              </span>
            </label>

            {error && (
              <div className="p-2.5 bg-[#D71518]/10 dark:bg-[#D71518]/20 border border-[#D71518]/30 rounded text-xs text-[#B01013] dark:text-[#FF8A8C]">
                {error}
              </div>
            )}

            <div className="flex justify-center pt-1">
              <button
                type="submit"
                disabled={isCollecting}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-b from-[#82C623] to-[#68AA14] hover:from-[#76B61D] hover:to-[#5C9810] disabled:opacity-70 rounded-[3px] shadow-xs cursor-pointer"
              >
                {isCollecting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isCollecting ? 'Collecting Payment...' : 'Collect Payment'}</span>
              </button>
            </div>
          </form>
        </div>
        </div>
      )}
    </div>
  );
}
