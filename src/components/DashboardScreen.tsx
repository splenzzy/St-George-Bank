import React, { useState } from 'react';
import {
  Bell,
  Box,
  CreditCard,
  MapPin,
  Menu,
  MoreVertical,
  Send,
  Star,
  X,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';
import { ActiveTab, BankAccount } from '../types/banking';
import { useBackHandler } from '../hooks/useNavigationHistory';
import { formatBsb, formatCurrency } from '../utils/formatters';
import { StGeorgeAppLogo, StGeorgeDragonMark } from './StGeorgeBrand';

interface DashboardScreenProps {
  customerName: string;
  firstName: string;
  accounts: BankAccount[];
  selectedAccountId: string;
  activeTab: ActiveTab;
  unreadCount: number;
  onSelectAccount: (accountId: string) => void;
  onPayFromAccount: (accountId: string) => void;
  onChangeTab: (tab: ActiveTab) => void;
  onQuickPay: () => void;
  onOpenFavourites: () => void;
  onOpenDigitalCard: () => void;
  onOpenBranchAtm: () => void;
  onLogout: () => void;
}

export function DashboardScreen({
  customerName,
  firstName,
  accounts,
  selectedAccountId,
  activeTab,
  unreadCount,
  onSelectAccount,
  onPayFromAccount,
  onChangeTab,
  onQuickPay,
  onOpenFavourites,
  onOpenDigitalCard,
  onOpenBranchAtm,
  onLogout,
}: DashboardScreenProps) {
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedPrimary, setCopiedPrimary] = useState(false);

  useBackHandler('dashboard-menu', menuOpen, () => setMenuOpen(false));
  useBackHandler('dashboard-summary', summaryOpen, () => setSummaryOpen(false));

  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const primaryAccount = accounts[0];

  const handleCopyBsbAcc = () => {
    if (!primaryAccount) return;
    navigator.clipboard?.writeText(`BSB ${primaryAccount.bsb} Acc ${primaryAccount.accountNumber}`);
    setCopiedPrimary(true);
    setTimeout(() => setCopiedPrimary(false), 1800);
  };

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-[#EAEAEA]">
      {/* Top White App Bar (matches images__31__96b39930.jpeg) */}
      <header className="shrink-0 bg-white px-3 py-2 flex items-center justify-between border-b border-[#DCDCDC] relative z-30">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Open banking menu"
            className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[#D71518] hover:bg-black/5 rounded transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('accounts')}
            className="flex items-center gap-1.5 cursor-pointer"
            aria-label="Accounts home"
          >
            <StGeorgeDragonMark className="w-7 h-7" />
            <svg viewBox="0 0 60 8" className="w-7 h-1.5 -ml-1 mt-4" fill="none" aria-hidden="true">
              <path
                d="M2 5.5C15 2.5 36 2 58 3.5"
                stroke="#FDB913"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="px-3.5 py-1.5 text-[13px] font-medium text-[#2A332E] bg-[#F5F5F5] hover:bg-[#EAEAEA] border border-[#C8C8C8] rounded-[3px] transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Slide-down Side Menu Drawer when red 3-dots is clicked */}
      {menuOpen && (
        <div className="shrink-0 bg-white border-b border-[#D2D2D2] shadow-md px-4 py-3 z-20 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-[#ECECEC]">
            <div className="flex items-center gap-2.5">
              <StGeorgeAppLogo className="w-9 h-9 rounded-lg" />
              <div>
                <div className="text-sm font-semibold text-[#1C2B23]">{customerName}</div>
                <div className="text-xs text-[#5A645F] font-mono-num">
                  BSB {formatBsb(primaryAccount.bsb)} · Acc {primaryAccount.accountNumber}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-1.5 rounded-full hover:bg-black/5 text-[#5A645F] cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onChangeTab('accounts');
                setMenuOpen(false);
              }}
              className="flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#F4F6F4] hover:bg-[#E8ECE8] rounded text-[#1C2B23] cursor-pointer"
            >
              <span>All Accounts</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenDigitalCard();
                setMenuOpen(false);
              }}
              className="flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#F4F6F4] hover:bg-[#E8ECE8] rounded text-[#1C2B23] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#0A3B23]" />
                Digital Card
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenBranchAtm();
                setMenuOpen(false);
              }}
              className="flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#F4F6F4] hover:bg-[#E8ECE8] rounded text-[#1C2B23] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0A3B23]" />
                Branch &amp; ATM
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopyBsbAcc}
              className="flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#F4F6F4] hover:bg-[#E8ECE8] rounded text-[#1C2B23] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                {copiedPrimary ? (
                  <Check className="w-3.5 h-3.5 text-[#68AA14]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#5A645F]" />
                )}
                {copiedPrimary ? 'Copied BSB/Acc' : 'Copy BSB & Acc'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Iconic St.George Green Banner ("Hi James" + "Quick Pay" + Star corner + bottom bump tab) */}
      <div className="shrink-0 relative bg-gradient-to-b from-[#74B71B] to-[#65A613] px-4 py-3.5 shadow-sm z-10">
        {/* Red Top-Right Star Corner Ribbon */}
        <button
          type="button"
          onClick={onOpenFavourites}
          aria-label="Favourite payees"
          title="Favourite payees"
          className="absolute top-0 right-0 w-10 h-10 overflow-hidden cursor-pointer group"
        >
          <span
            className="absolute top-0 right-0 w-14 h-14 bg-[#D71518] group-hover:bg-[#B81114] transition-colors origin-top-right rotate-45 translate-x-7 -translate-y-7"
          />
          <Star className="w-3.5 h-3.5 text-white fill-white absolute top-1.5 right-1.5" />
        </button>

        <div className="flex items-center justify-between pr-6">
          <h1 className="font-display text-[23px] font-normal tracking-tight leading-none">
            <span className="text-[#F4FCE8]">Hi </span>
            <span className="text-[#1E3B0C] font-medium">{firstName}</span>
          </h1>
          <button
            type="button"
            onClick={onQuickPay}
            className="text-[13.5px] font-semibold text-[#1E3B0C] hover:text-white transition-colors px-2 py-1 rounded cursor-pointer"
          >
            Quick Pay
          </button>
        </div>

        {/* Bottom Center Semi-Circular Tab Bump */}
        <button
          type="button"
          onClick={() => setSummaryOpen((v) => !v)}
          aria-label="Toggle total balance summary"
          className="absolute left-1/2 -translate-x-1/2 -bottom-4 w-12 h-5 bg-[#65A613] hover:bg-[#5B9710] rounded-b-full flex items-center justify-center shadow-sm cursor-pointer transition-colors z-20"
        >
          <Menu className="w-4 h-3.5 text-[#1E3B0C]" />
        </button>
      </div>

      {/* Expandable Total Cash Summary Bar */}
      {summaryOpen && (
        <div className="shrink-0 bg-[#F8FBF3] border-b border-[#CFE2B4] px-4 pt-5 pb-3 text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[#4B5A42]">Total Portfolio Balance ({accounts.length} accounts)</span>
            <div className="text-[16px] font-bold text-[#1C2B23] tabular-nums mt-0.5">
              {formatCurrency(totalBalance)}
            </div>
          </div>
          <div className="text-right">
            <div className="font-medium text-[#1C2B23]">{customerName}</div>
            <div className="text-[#4B5A42] font-mono-num">
              BSB {primaryAccount.bsb} · Acc {primaryAccount.accountNumber}
            </div>
          </div>
        </div>
      )}

      {/* Accounts List (exact visual structure of images__31__96b39930.jpeg) */}
      <div className="flex-1 min-h-0 overflow-y-auto pt-2 pb-2">
        <div className="divide-y divide-[#D4D4D4] border-t border-b border-[#D4D4D4]">
          {accounts.map((account) => {
            const isSelected = account.id === selectedAccountId && activeTab === 'accounts';
            return (
              <div
                key={account.id}
                className={`relative transition-colors ${
                  isSelected
                    ? 'bg-white'
                    : 'bg-[#ECECEC] hover:bg-[#F5F5F5]'
                }`}
              >
                {/* Red Diagonal Corner Ribbon "PAY" */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPayFromAccount(account.id);
                  }}
                  aria-label={`Pay from ${account.name}`}
                  className="absolute top-0 right-0 w-11 h-11 overflow-hidden z-10 cursor-pointer group"
                >
                  <span className="absolute top-0 right-0 w-16 h-6 bg-[#D71518] group-hover:bg-[#B01013] transition-colors rotate-45 translate-x-4 translate-y-1 flex items-center justify-center shadow-xs">
                    <span className="text-[9px] font-bold tracking-wider text-white">PAY</span>
                  </span>
                </button>

                {/* Main Row Click Target */}
                <button
                  type="button"
                  onClick={() => onSelectAccount(account.id)}
                  className="w-full text-left px-4 py-4 pr-10 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="text-[19px] font-semibold text-[#1C2B23] tabular-nums leading-tight">
                      {formatCurrency(account.balance)}
                    </div>
                    <div className="text-[12px] text-[#555D58] tabular-nums mt-0.5">
                      {formatCurrency(account.available)} avail
                    </div>
                  </div>

                  <div className="text-right sm:text-left min-w-[140px]">
                    <div className="text-[14px] font-semibold text-[#D71518] leading-tight">
                      {account.name}
                    </div>
                    <div className="text-[13px] font-mono-num text-[#333A36] tabular-nums mt-0.5">
                      {account.bsb} {account.accountNumber}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Helpful Quick Tools Strip below accounts */}
        <div className="px-4 py-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenDigitalCard}
            className="bg-white border border-[#D8D8D8] rounded-[3px] px-3 py-2.5 flex items-center gap-2 text-xs font-medium text-[#1C2B23] hover:bg-[#F9FAF9] transition-colors cursor-pointer"
          >
            <span className="w-6 h-4 rounded-[2px] bg-[#0A3B23] flex flex-col justify-start pt-1 overflow-hidden shrink-0">
              <span className="w-full h-[2px] bg-white/95 block" />
            </span>
            <span>Digital Card</span>
          </button>
          <button
            type="button"
            onClick={onOpenBranchAtm}
            className="bg-white border border-[#D8D8D8] rounded-[3px] px-3 py-2.5 flex items-center gap-2 text-xs font-medium text-[#1C2B23] hover:bg-[#F9FAF9] transition-colors cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#0A3B23] shrink-0" />
            <span>Branch &amp; ATM</span>
          </button>
        </div>
      </div>

      {/* Bottom 5-Tab Navigation Bar (exact match to images__31__96b39930.jpeg) */}
      <nav
        aria-label="Primary banking navigation"
        className="shrink-0 relative z-30 bg-gradient-to-b from-[#F5F5F5] to-[#DCDCDC] border-t border-[#C4C4C4] h-[64px] px-1 grid grid-cols-5 items-center"
      >
        {/* 1. Payments (Raised Circular Disc) */}
        <button
          type="button"
          onClick={() => onChangeTab('payments')}
          className="relative flex flex-col items-center justify-center h-full cursor-pointer group"
        >
          <div
            className={`w-12 h-12 -mt-4 rounded-full flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.16)] border transition-all ${
              activeTab === 'payments'
                ? 'bg-white border-[#D71518] scale-105'
                : 'bg-white border-[#D2D2D2] group-hover:border-[#D71518]'
            }`}
          >
            <span className="w-7 h-7 rounded-full border-2 border-[#D71518] flex items-center justify-center text-[15px] font-bold text-[#D71518]">
              $
            </span>
          </div>
          <span
            className={`text-[10.5px] font-medium mt-0.5 whitespace-nowrap ${
              activeTab === 'payments' ? 'text-[#D71518] font-semibold' : 'text-[#2C3832]'
            }`}
          >
            Payments
          </span>
        </button>

        {/* 2. Invitations */}
        <button
          type="button"
          onClick={() => onChangeTab('invitations')}
          className={`flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
            activeTab === 'invitations' ? 'text-[#0A3B23] font-semibold' : 'text-[#3A433E] hover:text-[#1C2B23]'
          }`}
        >
          <Box className="w-5 h-5 stroke-[1.75]" />
          <span className="text-[10.5px] font-medium mt-1 whitespace-nowrap">Invitations</span>
        </button>

        {/* 3. Cash (ATM Cardless Cash) */}
        <button
          type="button"
          onClick={() => onChangeTab('cash')}
          className={`flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
            activeTab === 'cash' ? 'text-[#0A3B23] font-semibold' : 'text-[#3A433E] hover:text-[#1C2B23]'
          }`}
        >
          {/* Custom ATM / Cash icon matching Image 4 */}
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75">
            <rect x="3" y="4" width="18" height="5" rx="1" />
            <path d="M6 9v10h12V9" />
            <text x="12" y="16.5" textAnchor="middle" fontSize="7.5" fill="currentColor" stroke="none" fontWeight="700">
              $
            </text>
          </svg>
          <span className="text-[10.5px] font-medium mt-1 whitespace-nowrap">Cash</span>
        </button>

        {/* 4. Services */}
        <button
          type="button"
          onClick={() => onChangeTab('services')}
          className={`flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
            activeTab === 'services' ? 'text-[#0A3B23] font-semibold' : 'text-[#3A433E] hover:text-[#1C2B23]'
          }`}
        >
          <Bell className="w-5 h-5 stroke-[1.75]" />
          <span className="text-[10.5px] font-medium mt-1 whitespace-nowrap">Services</span>
        </button>

        {/* 5. Messages */}
        <button
          type="button"
          onClick={() => onChangeTab('messages')}
          className={`relative flex flex-col items-center justify-center h-full cursor-pointer transition-colors ${
            activeTab === 'messages' ? 'text-[#0A3B23] font-semibold' : 'text-[#3A433E] hover:text-[#1C2B23]'
          }`}
        >
          <div className="relative">
            <Send className="w-5 h-5 stroke-[1.75]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#68AA14] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-medium mt-1 whitespace-nowrap">Messages</span>
        </button>
      </nav>
    </div>
  );
}
