import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Info,
  Lock,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Unlock,
  Wifi,
} from 'lucide-react';
import { DigitalCardState } from '../types/banking';
import { StGeorgeDragonMark } from './StGeorgeBrand';

interface DigitalCardViewProps {
  customerName: string;
  card: DigitalCardState;
  onUpdateCard: (patch: Partial<DigitalCardState>) => void;
  onRefreshCvv: () => void;
  onBack?: () => void;
}

export function DigitalCardView({
  customerName,
  card,
  onUpdateCard,
  onRefreshCvv,
  onBack,
}: DigitalCardViewProps) {
  const [revealDetails, setRevealDetails] = useState(true);
  const [copiedNum, setCopiedNum] = useState(false);
  const [showCvvTooltip, setShowCvvTooltip] = useState(false);

  const maskedNumber = `•••• •••• •••• ${card.cardNumber.slice(-4)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(card.cardNumber.replace(/\s+/g, ''));
    setCopiedNum(true);
    setTimeout(() => setCopiedNum(false), 1800);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#F7F8F7]">
      {/* Header matching images__40__7b7f7941.jpeg */}
      <header className="shrink-0 bg-white px-4 py-3 border-b border-[#E5E7E5] flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="p-1 -ml-1 rounded-full hover:bg-black/5 text-[#1C2B23] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h2 className="font-display text-[17px] font-semibold text-[#1C2B23]">Digital Card</h2>
        </div>

        <button
          type="button"
          onClick={() => setRevealDetails((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0A3B23] bg-[#F1F6EC] hover:bg-[#E4EEDB] rounded-[4px] transition-colors cursor-pointer"
        >
          {revealDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{revealDetails ? 'Hide details' : 'Show details'}</span>
        </button>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="p-4 sm:p-5 space-y-4 max-w-xl mx-auto w-full">
        {/* Vibrant Red St.George Visa Card matching images__40__7b7f7941.jpeg */}
        <div className="bg-white border border-[#E5E7E5] rounded-[4px] p-4 sm:p-5 shadow-xs">
          <div
            className={`relative aspect-[1.586/1] max-w-[340px] mx-auto rounded-xl p-5 text-white shadow-md overflow-hidden flex flex-col justify-between transition-all ${
              card.locked
                ? 'bg-gradient-to-br from-[#4D524F] to-[#2B2F2D] grayscale'
                : 'bg-gradient-to-br from-[#EE1C25] via-[#DC141D] to-[#BC0E16]'
            }`}
          >
            {/* Top-left St.George dragon + white st.george + yellow brush */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-1.5">
                <div className="bg-white/95 rounded p-0.5">
                  <StGeorgeDragonMark className="w-6 h-6" />
                </div>
                <div className="flex flex-col leading-none">
                  <span className="font-display font-bold text-[17px] tracking-tight text-white">
                    st.george
                  </span>
                  <svg viewBox="0 0 60 8" className="w-7 h-1.5 -mt-0.5" fill="none" aria-hidden="true">
                    <path d="M2 5.5C15 2.5 36 2 58 3.5" stroke="#FDB913" strokeWidth="3.2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              {card.locked && (
                <span className="text-[11px] font-bold uppercase tracking-wider bg-black/35 px-2 py-0.5 rounded">
                  Locked
                </span>
              )}
            </div>

            {/* Middle-right Contactless wave icon */}
            <div className="flex justify-end items-center pr-1">
              <Wifi className="w-6 h-6 rotate-90 text-white/90" />
            </div>

            {/* Bottom-right VISA logo */}
            <div className="flex items-end justify-between">
              <span className="text-[11px] text-white/80 font-medium">Complete Freedom</span>
              <span className="text-[24px] font-extrabold italic tracking-tight leading-none">
                VISA
              </span>
            </div>
          </div>
        </div>

        {/* Info & Key-Value Details Card matching images__40__7b7f7941.jpeg */}
        <div className="bg-white border border-[#E5E7E5] rounded-[4px] p-4 sm:p-5 space-y-4 shadow-xs">
          <div>
            <h3 className="text-[14.5px] font-bold text-[#1C2B23]">
              Digital card: shop safer online
            </h3>
            <p className="text-[12.5px] text-[#5A645F] leading-relaxed mt-1.5">
              Your digital card allows you to make payments online or connect to your digital wallets to use in store. The 3-digit Dynamic CVV changes every 24 hours for added protection.
            </p>
          </div>

          <div className="divide-y divide-[#F0F0F0] border-t border-[#F0F0F0] text-[13px]">
            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#5A645F]">Cardholder name</span>
              <span className="font-medium text-[#1C2B23]">{customerName}</span>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#5A645F]">Card number</span>
              <div className="flex items-center gap-2">
                <span className="font-mono-num font-medium text-[#1C2B23]">
                  {revealDetails ? card.cardNumber : maskedNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy card number"
                  className="p-1 text-[#5A645F] hover:text-[#1C2B23] rounded hover:bg-[#F3F4F3] cursor-pointer"
                >
                  {copiedNum ? (
                    <Check className="w-3.5 h-3.5 text-[#3B6B08]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <span className="text-[#5A645F]">Card expiry date</span>
              <span className="font-mono-num font-medium text-[#1C2B23]">
                {revealDetails ? card.expiry : '••/••'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 text-[#5A645F]">
                <span>Dynamic CVV</span>
                <button
                  type="button"
                  onClick={() => setShowCvvTooltip((v) => !v)}
                  aria-label="About Dynamic CVV"
                  className="text-[#D71518] hover:text-[#B01013] cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num font-semibold text-[#1C2B23]">
                  {revealDetails ? card.cvv : '•••'}
                </span>
                <button
                  type="button"
                  onClick={onRefreshCvv}
                  title="Refresh Dynamic CVV"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#0A3B23] bg-[#F1F6EC] hover:bg-[#E4EEDB] rounded cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>New CVV</span>
                </button>
              </div>
            </div>
          </div>

          {showCvvTooltip && (
            <div className="p-3 bg-[#F6F9F2] border border-[#DCE6D0] rounded-[4px] text-xs text-[#2C3832]">
              Your Dynamic CVV updates automatically every 24 hours (or whenever you tap New CVV) so stolen card details cannot be reused.
            </div>
          )}
        </div>

        {/* Security & Spending Controls */}
        <div className="bg-white divide-y divide-[#ECECEC] border border-[#E6E6E6] rounded-[4px] shadow-xs">
          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {card.locked ? (
                <Lock className="w-4 h-4 text-[#D71518]" />
              ) : (
                <Unlock className="w-4 h-4 text-[#3B6B08]" />
              )}
              <div>
                <div className="text-sm font-medium text-[#1C2B23]">Temporary Card Lock</div>
                <div className="text-xs text-[#5A645F]">
                  Block new card purchases while keeping direct debits active
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateCard({ locked: !card.locked })}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[3px] transition-colors cursor-pointer ${
                card.locked
                  ? 'bg-[#D71518] text-white'
                  : 'bg-[#ECECEC] text-[#1C2B23] hover:bg-[#E0E0E0]'
              }`}
            >
              {card.locked ? 'Unlock Card' : 'Lock Card'}
            </button>
          </div>

          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 text-[#0A3B23]" />
              <div>
                <div className="text-sm font-medium text-[#1C2B23]">Online Payments</div>
                <div className="text-xs text-[#5A645F]">Allow card-not-present online checkouts</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={card.onlineShopping}
              onChange={(e) => onUpdateCard({ onlineShopping: e.target.checked })}
              className="w-4 h-4 accent-[#0A3B23] cursor-pointer"
            />
          </div>

          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-[#0A3B23]" />
              <div>
                <div className="text-sm font-medium text-[#1C2B23]">International Transactions</div>
                <div className="text-xs text-[#5A645F]">Enable overseas &amp; foreign currency spend</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={card.internationalPayments}
              onChange={(e) => onUpdateCard({ internationalPayments: e.target.checked })}
              className="w-4 h-4 accent-[#0A3B23] cursor-pointer"
            />
          </div>

          <div className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="w-4 h-4 text-[#0A3B23]" />
              <div>
                <div className="text-sm font-medium text-[#1C2B23]">Digital Wallet Tap &amp; Pay</div>
                <div className="text-xs text-[#5A645F]">Active on Apple Pay &amp; Google Wallet</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={card.contactlessEnabled}
              onChange={(e) => onUpdateCard({ contactlessEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#0A3B23] cursor-pointer"
            />
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
