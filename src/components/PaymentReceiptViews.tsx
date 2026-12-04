import React, { useState } from 'react';
import { Check, Loader2, Menu, Plus, Share2 } from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { formatCurrency } from '../utils/formatters';

export interface PaymentReceiptData {
  direction?: 'incoming' | 'outgoing';
  recipientName: string;
  amount: number;
  receiptNo: string;
  paymentDetailsId: string;
  transactionDate: string;
  sentViaOsko: boolean;
  isNewPayee?: boolean;
  subtitle?: string;
}

export function OskoLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 select-none text-[#1A1D1B] dark:text-[#ECF1ED]">
      <span className="text-[19px] font-medium tracking-tight">Osko</span>
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <g transform="rotate(-50 14 14)">
          <circle
            cx="14"
            cy="14"
            r="10.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeDasharray="51 16"
          />
          <circle
            cx="14"
            cy="14"
            r="5.8"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeDasharray="27 10"
          />
        </g>
        <circle cx="14" cy="14" r="2.1" fill="currentColor" />
      </svg>
    </span>
  );
}

export function PaymentSentScreen({
  receipt,
  isFavourite,
  onViewDetails,
  onAddFavourite,
  onDone,
}: {
  receipt: PaymentReceiptData;
  isFavourite: boolean;
  onViewDetails: () => void;
  onAddFavourite: () => void;
  onDone: () => void;
}) {
  const [shared, setShared] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [addingFav, setAddingFav] = useState(false);
  const { notifySuccess, notifyError } = useActionFeedback();

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    const text = `St.George Osko Payment Receipt\nPaid ${formatCurrency(receipt.amount)} to ${
      receipt.recipientName
    }\nPayment details: ${receipt.paymentDetailsId}\nReceipt no: ${receipt.receiptNo}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'St.George Payment Receipt', text });
        notifySuccess('Payment receipt shared.');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        notifySuccess('Payment receipt copied to clipboard.');
      } else {
        throw new Error('Clipboard unavailable');
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        notifyError('Could not share or copy receipt on this device.');
      }
    } finally {
      setSharing(false);
    }
  };

  const handleAddFavouriteClick = () => {
    if (isFavourite || addingFav) return;
    setAddingFav(true);
    window.setTimeout(() => {
      onAddFavourite();
      setAddingFav(false);
      notifySuccess(`Added ${receipt.recipientName} to favourite payees.`);
    }, 300);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131C17] justify-between transition-colors">
      <div className="p-6 sm:p-8 max-w-md mx-auto w-full flex-1 min-h-0 overflow-y-auto flex flex-col">
        <div className="my-auto">
        {/* Green Circle Checkmark matching images__37__0ec751bd.jpeg */}
        <div className="w-16 h-16 rounded-full bg-[#0C7D26] flex items-center justify-center text-white mb-6">
          <Check className="w-9 h-9 stroke-[2.5]" />
        </div>

        <h2 className="font-display text-[28px] font-bold text-[#141A16] dark:text-[#ECF1ED] tracking-tight">
          Sent
        </h2>

        <p className="mt-3 text-[16px] text-[#2C332E] dark:text-[#C8D2CC] leading-snug">
          We&apos;ve sent <span className="font-semibold tabular-nums">{formatCurrency(receipt.amount)}</span> to{' '}
          <span className="font-semibold">{receipt.recipientName}</span>
        </p>

        <p className="mt-4 text-[14.5px] text-[#3B423D] dark:text-[#9AA8A0] leading-relaxed">
          They should have this Osko payment within a minute! For first time payees a security hold of up to 24 hrs may be applied.
        </p>

        <button
          type="button"
          onClick={onViewDetails}
          className="mt-5 text-left text-[15px] text-[#2C332E] dark:text-[#C8D2CC] hover:underline cursor-pointer"
        >
          Payment details{' '}
          <span className="text-[#9E524E] dark:text-[#FF8A8C] font-mono-num font-medium">
            {receipt.paymentDetailsId}
          </span>
        </button>

        {/* Share & Add favourite buttons matching images__37__0ec751bd.jpeg */}
        <div className="mt-8 flex items-start gap-12">
          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="flex flex-col items-center gap-2 text-[#1C2B23] dark:text-[#ECF1ED] hover:text-[#D71518] dark:hover:text-[#FF7A7D] disabled:opacity-70 transition-colors cursor-pointer"
          >
            {sharing ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0A3B23] dark:text-[#89CF29]" />
            ) : (
              <Share2 className="w-5 h-5 stroke-[1.75]" />
            )}
            <span className="text-[12.5px] font-medium">
              {sharing ? 'Sharing...' : shared ? 'Copied' : 'Share'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleAddFavouriteClick}
            disabled={isFavourite || addingFav}
            className="flex flex-col items-center gap-2 text-[#1C2B23] dark:text-[#ECF1ED] hover:text-[#D71518] dark:hover:text-[#FF7A7D] disabled:opacity-70 transition-colors cursor-pointer"
          >
            {addingFav ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#0C7D26] dark:text-[#89CF29]" />
            ) : isFavourite ? (
              <Check className="w-5 h-5 text-[#0C7D26] dark:text-[#89CF29]" />
            ) : (
              <Plus className="w-5 h-5 stroke-[1.75]" />
            )}
            <span className="text-[12.5px] font-medium text-center leading-tight">
              {addingFav ? 'Saving...' : isFavourite ? 'Added\nfavourite' : 'Add\nfavourite'}
            </span>
          </button>
        </div>
        </div>
      </div>

      {/* Full-width red Done CTA matching images__37__0ec751bd.jpeg */}
      <div className="shrink-0 p-4 pt-2 bg-white dark:bg-[#131C17] border-t border-[#F0F0F0] dark:border-[#24322A]">
        <button
          type="button"
          onClick={onDone}
          className="w-full py-3.5 text-[15px] font-semibold text-white bg-[#EE1C25] hover:bg-[#D4151D] rounded-[4px] transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export function PaymentDetailsScreen({
  receipt,
  onBack,
}: {
  receipt: PaymentReceiptData;
  onBack: () => void;
}) {
  const isIncoming = receipt.direction === 'incoming';

  if (isIncoming) {
    return (
      <div className="flex flex-col h-full min-h-0 bg-[#F9F9F8] dark:bg-[#131C17] transition-colors">
        <div className="flex-1 min-h-0 overflow-y-auto p-6 sm:p-8 max-w-md mx-auto w-full">
          <div>
            {/* Green Circle Checkmark matching incoming receipt */}
            <div className="w-16 h-16 rounded-full bg-[#107B27] flex items-center justify-center text-white mt-2">
              <Check className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div className="mt-6">
              <h3 className="font-display text-[26px] sm:text-[28px] font-bold text-[#141A16] dark:text-[#ECF1ED] leading-[1.18] tracking-[-0.015em]">
                Received <span className="tabular-nums">{formatCurrency(receipt.amount)}</span> from{' '}
                {receipt.recipientName}
              </h3>
              <div className="mt-4 text-[14px] text-[#5B605D] dark:text-[#9AA8A0] font-mono-num tracking-[0.01em]">
                Receipt no: {receipt.receiptNo}
              </div>
            </div>

            <hr className="border-[#E0E2E0] dark:border-[#24322A] my-6" />

            <div className="space-y-5">
              <div>
                <div className="text-[13.5px] text-[#666C68] dark:text-[#9AA8A0]">Received from</div>
                <div className="text-[15.5px] font-medium text-[#141A16] dark:text-[#ECF1ED] mt-1">
                  {receipt.recipientName}
                </div>
                {receipt.subtitle && (
                  <div className="text-[13.5px] text-[#5B605D] dark:text-[#9AA8A0] mt-1">{receipt.subtitle}</div>
                )}
              </div>

              <div>
                <div className="text-[13.5px] text-[#666C68] dark:text-[#9AA8A0]">Transaction Date</div>
                <div className="text-[15px] font-medium text-[#141A16] dark:text-[#ECF1ED] mt-1 uppercase tracking-[0.01em]">
                  {receipt.transactionDate}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8">
            {receipt.sentViaOsko && (
              <div className="flex items-center gap-3">
                <span className="text-[15px] text-[#1C2B23] dark:text-[#C8D2CC]">Received through</span>
                <OskoLogo />
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 p-6 pt-3 max-w-md mx-auto w-full bg-[#F9F9F8] dark:bg-[#131C17]">
          <button
            type="button"
            onClick={onBack}
            className="w-full py-3.5 text-[15px] font-medium text-white bg-[#DF1B22] hover:bg-[#C6161C] rounded-[4px] transition-colors cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-white dark:bg-[#131C17] transition-colors">
      {/* Header matching images__1__571fa68e.png */}
      <header className="shrink-0 px-4 py-3 flex items-center justify-between border-b border-[#ECECEC] dark:border-[#24322A]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#3B423D] dark:text-[#ECF1ED] hover:bg-black/5 dark:hover:bg-white/10 rounded cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-[15px] font-medium text-[#1C2B23] dark:text-[#ECF1ED]">Payment Details</h2>
        <div className="w-10" />
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto p-6 max-w-md mx-auto w-full space-y-5">
        {/* Green Circle Checkmark */}
        <div className="w-14 h-14 rounded-full bg-[#0C7D26] flex items-center justify-center text-white">
          <Check className="w-8 h-8 stroke-[2.5]" />
        </div>

        <div>
          <h3 className="font-display text-[24px] font-bold text-[#141A16] dark:text-[#ECF1ED] leading-tight">
            Paid {formatCurrency(receipt.amount)} to
            <br />
            {receipt.recipientName}
          </h3>
          <div className="mt-3 text-[13.5px] text-[#666C68] dark:text-[#9AA8A0] font-mono-num">
            Receipt no: {receipt.receiptNo}
          </div>
        </div>

        <hr className="border-[#E6E8E6] dark:border-[#24322A]" />

        <div className="space-y-4">
          <div>
            <div className="text-[13px] text-[#666C68] dark:text-[#9AA8A0]">Paid to</div>
            <div className="text-[14.5px] font-medium text-[#141A16] dark:text-[#ECF1ED] mt-0.5">
              {receipt.recipientName}
            </div>
            {receipt.subtitle && (
              <div className="text-[12px] text-[#666C68] dark:text-[#9AA8A0] mt-0.5">{receipt.subtitle}</div>
            )}
          </div>

          <div>
            <div className="text-[13px] text-[#666C68] dark:text-[#9AA8A0]">Transaction Date</div>
            <div className="text-[14.5px] font-medium text-[#141A16] dark:text-[#ECF1ED] mt-0.5 uppercase">
              {receipt.transactionDate}
            </div>
          </div>

          <p className="text-[13.5px] text-[#3B423D] dark:text-[#9AA8A0] leading-relaxed">
            As a new Payee we may put a security hold on payments to them
          </p>

          {receipt.sentViaOsko && (
            <div className="pt-2 flex items-center gap-3">
              <span className="text-[14px] text-[#1C2B23] dark:text-[#C8D2CC]">Sent through Osko</span>
              <OskoLogo />
            </div>
          )}
        </div>

        <div className="pt-4">
          <button
            type="button"
            onClick={onBack}
            className="w-full py-3 text-sm font-semibold text-white bg-[#EE1C25] hover:bg-[#D4151D] rounded-[4px] cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
