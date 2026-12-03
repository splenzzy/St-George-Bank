import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Clock,
  MapPin,
  RotateCw,
  Settings,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { BankAccount, Transaction, WelcomeToolModal } from '../types/banking';
import { formatCurrency } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallControls';
import { StGeorgePolygonalBackdrop, StGeorgeWordmark } from './StGeorgeBrand';

interface WelcomeScreenProps {
  customerName: string;
  accounts: BankAccount[];
  transactions: Transaction[];
  quickBalanceVisible: boolean;
  quickBalanceUpdatedAt: string;
  unreadCount: number;
  onToggleQuickBalance: () => void;
  onRefreshQuickBalance: () => void;
  onSelectAccount: (accountId: string) => void;
  onOpenModal: (modal: WelcomeToolModal) => void;
  onLogOn: () => void;
}

export function WelcomeScreen({
  customerName,
  accounts,
  transactions,
  quickBalanceVisible,
  quickBalanceUpdatedAt,
  unreadCount,
  onToggleQuickBalance,
  onRefreshQuickBalance,
  onSelectAccount,
  onOpenModal,
  onLogOn,
}: WelcomeScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [expandedTxAccountId, setExpandedTxAccountId] = useState<string | null>(null);

  const quickAccounts = accounts.filter((a) => a.quickBalanceEnabled);

  const handleRefresh = () => {
    setRefreshing(true);
    onRefreshQuickBalance();
    setTimeout(() => setRefreshing(false), 450);
  };

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-white overflow-hidden">
      {/* Top Bar stays static */}
      <header className="shrink-0 bg-white flex items-center justify-between px-4 pt-3 pb-2 relative z-30">
        <StGeorgeWordmark />
        <div className="flex items-center gap-1.5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => onOpenModal('notifications')}
            aria-label="Notifications"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5 text-[#666967] fill-[#666967]" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#D71518] ring-2 ring-white" />
            )}
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
        {/* Top White Welcome Region (matches e84dd93f...png and unnamed_ccb42ea4.webp) */}
        <div className="relative z-20 bg-white shrink-0">

        {/* Welcome Greeting + Travel Promo + Profile Avatar */}
        <div className="px-4 pt-2 pb-4 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-[30px] font-normal tracking-tight text-[#1C2B23] leading-tight">
              Welcome
            </h1>
            <div className="mt-2.5 text-[13.5px] leading-[1.38] text-[#222B26]">
              <p className="font-bold text-[#1C2B23]">Travelling?</p>
              <p>$50 on us + win a $10k holiday.</p>
              <p>New cards. T&amp;Cs apply</p>
              <button
                type="button"
                onClick={() => onOpenModal('travel-offer')}
                className="mt-0.5 inline-flex items-center gap-0.5 text-[13.5px] font-medium text-[#D71518] hover:underline cursor-pointer"
              >
                <span>Learn more</span>
                <ChevronRight className="w-3.5 h-3.5 mt-0.5" />
              </button>
            </div>
          </div>

          {/* Profile Silhouette Avatar with Dark Green Settings Gear Badge */}
          <button
            type="button"
            onClick={() => onOpenModal('profile')}
            aria-label={`Profile and settings for ${customerName}`}
            className="relative shrink-0 mt-3 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A3B23] rounded-full p-1"
            title={`${customerName} · Profile & Quick Balance settings`}
          >
            <div className="w-[62px] h-[62px] flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
                <circle cx="32" cy="20" r="12.5" fill="#6F706E" />
                <path
                  d="M11 55C11 42.5 20.5 34 32 34C43.5 34 53 42.5 53 55C47.5 58.2 39.8 60 32 60C24.2 60 16.5 58.2 11 55Z"
                  fill="#6F706E"
                />
              </svg>
            </div>
            <span className="absolute right-0.5 bottom-0.5 w-6 h-6 rounded-full bg-[#0A3B23] ring-2 ring-white flex items-center justify-center group-hover:scale-105 transition-transform">
              <Settings className="w-3.5 h-3.5 text-white" />
            </span>
          </button>
        </div>
      </div>

      {/* Transition Zone: Quick Balance Card + 3 White Action Tiles + Green Polygonal Dragon Backdrop */}
      <div className="relative flex-1 flex flex-col">
        {/* Background layer starts partway behind the Quick Balance card, matching Image 2 & Image 5 */}
        <div className="absolute inset-x-0 top-10 bottom-0 z-0">
          <StGeorgePolygonalBackdrop showDragon />
        </div>

        {/* Foreground Cards */}
        <div className="relative z-10 px-3.5 pt-0.5 pb-6 flex flex-col flex-1">
          {/* Quick Balance Card */}
          <div className="bg-white rounded-[3px] shadow-[0_2px_8px_rgba(0,0,0,0.14)] border border-[#E6E6E6] overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-[15px] font-bold text-[#1C2B23]">Quick balance</span>
              <button
                type="button"
                onClick={onToggleQuickBalance}
                className="text-[14px] font-medium text-[#D71518] hover:text-[#B01013] px-2 py-1 -mr-2 rounded transition-colors cursor-pointer"
              >
                {quickBalanceVisible ? 'Hide' : 'Show'}
              </button>
            </div>

            {quickBalanceVisible && (
              <div>
                {quickAccounts.length === 0 ? (
                  <div className="px-4 py-4 border-t border-[#ECECEC] text-xs text-[#5A645F]">
                    No accounts enabled for Quick balance. Open Profile settings to select accounts.
                  </div>
                ) : (
                  quickAccounts.map((account) => {
                    const pct = Math.min(100, Math.round((account.dailySpent / account.dailyLimit) * 100));
                    const showBar = account.showBarGraph !== false;
                    const recentTxs = transactions
                      .filter((t) => t.accountId === account.id)
                      .slice(0, 10);
                    const isTxExpanded = expandedTxAccountId === account.id;
                    return (
                      <div key={account.id} className="border-t border-[#ECECEC]">
                        <button
                          type="button"
                          onClick={() => onSelectAccount(account.id)}
                          className="w-full text-left px-4 py-3 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-[15.5px] font-semibold text-[#1C2B23] tabular-nums">
                                {formatCurrency(account.available)} <span className="font-normal text-[14px]">avail</span>
                              </div>
                              <div className="text-[13px] text-[#5A645F] mt-0.5">{account.name}</div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#757D78] shrink-0" />
                          </div>

                          {showBar && (
                            <>
                              <div className="mt-2.5 h-[4px] w-full bg-[#E5E5E5] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#F37021] rounded-full transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[11px] text-[#7A827D] tabular-nums">
                                <span>$0</span>
                                <span>${account.dailyLimit}</span>
                              </div>
                            </>
                          )}
                        </button>

                        {account.showRecentTransactions && recentTxs.length > 0 && (
                          <div className="px-4 pb-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTxAccountId(isTxExpanded ? null : account.id)
                              }
                              className="text-[11.5px] font-medium text-[#0A3B23] hover:underline cursor-pointer"
                            >
                              {isTxExpanded
                                ? 'Hide recent transactions'
                                : `Recent transactions (${recentTxs.length})`}
                            </button>
                            {isTxExpanded && (
                              <div className="mt-2 divide-y divide-[#F0F0F0] border-t border-[#F0F0F0]">
                                {recentTxs.map((tx) => (
                                  <div
                                    key={tx.id}
                                    className="py-1.5 flex items-center justify-between text-[11.5px]"
                                  >
                                    <span className="text-[#2C3832] truncate pr-2">{tx.title}</span>
                                    <span
                                      className={`font-semibold tabular-nums shrink-0 ${
                                        tx.amount > 0 ? 'text-[#3B6B08]' : 'text-[#1C2B23]'
                                      }`}
                                    >
                                      {tx.amount > 0
                                        ? `+${formatCurrency(tx.amount)}`
                                        : formatCurrency(tx.amount)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {/* Updated timestamp & manual refresh */}
                <div className="px-4 py-2.5 border-t border-[#ECECEC] bg-[#FAFAFA] flex items-center justify-between text-[12px] text-[#555D58]">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#555D58]" />
                    <span className="tabular-nums">Updated: {quickBalanceUpdatedAt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    aria-label="Refresh Quick Balance"
                    className="p-1.5 -mr-1.5 rounded-full hover:bg-black/5 transition-colors cursor-pointer"
                  >
                    <RotateCw
                      className={`w-4 h-4 text-[#1C2B23] transition-transform duration-500 ${
                        refreshing ? 'rotate-360' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3 Equal-Width White Action Tiles (exact match to Image 2 & Image 5) */}
          <div className="grid grid-cols-3 gap-2.5 mt-3">
            <button
              type="button"
              onClick={() => onOpenModal('transfer')}
              className="bg-white rounded-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.16)] py-3.5 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#F9FAF9] active:scale-[0.98] transition-all min-h-[78px] cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full border-[1.75px] border-[#1C2B23] flex items-center justify-center text-[13px] font-semibold text-[#1C2B23]">
                $
              </span>
              <span className="text-[12px] font-medium text-[#2C3832] whitespace-nowrap">
                Transfer &amp; pay
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('digital-card')}
              className="bg-white rounded-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.16)] py-3.5 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#F9FAF9] active:scale-[0.98] transition-all min-h-[78px] cursor-pointer"
            >
              <span className="w-7 h-5 rounded-[3px] bg-[#0A3B23] flex flex-col justify-start pt-1.5 overflow-hidden">
                <span className="w-full h-[3px] bg-white/95 block" />
              </span>
              <span className="text-[12px] font-medium text-[#2C3832] whitespace-nowrap">
                Digital Card
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('branch-atm')}
              className="bg-white rounded-[2px] shadow-[0_2px_6px_rgba(0,0,0,0.16)] py-3.5 px-2 flex flex-col items-center justify-center gap-2 hover:bg-[#F9FAF9] active:scale-[0.98] transition-all min-h-[78px] cursor-pointer"
            >
              <MapPin className="w-6 h-6 text-[#1C2B23] stroke-[1.75]" />
              <span className="text-[12px] font-medium text-[#2C3832] whitespace-nowrap">
                Branch &amp; ATM
              </span>
            </button>
          </div>

          {/* Compact Log On Action anchored in bottom-left so the St.George dragon remains clear */}
          <div className="mt-auto pt-16 flex flex-col items-start">
            <button
              type="button"
              onClick={onLogOn}
              className="inline-flex items-center gap-2 bg-[#0A3B23] hover:bg-[#072C1A] text-white text-[13px] font-semibold px-4 py-2.5 rounded-[4px] shadow-[0_4px_14px_rgba(0,0,0,0.22)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#89CF29]" />
              <span>Log on</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
