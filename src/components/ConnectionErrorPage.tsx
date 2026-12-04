import React from 'react';
import { Loader2, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { StGeorgeAppLogo } from './StGeorgeBrand';

interface ConnectionErrorPageProps {
  isChecking: boolean;
  retryFeedback: string | null;
  onRetry: () => void;
}

export function ConnectionErrorPage({
  isChecking,
  retryFeedback,
  onRetry,
}: ConnectionErrorPageProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="h-dvh w-full bg-[#ECEFED] dark:bg-[#0B110E] flex flex-col overflow-y-auto transition-colors"
    >
      {/* Static Branded Header */}
      <header className="shrink-0 w-full bg-[#0A3B23] dark:bg-[#101C15] border-b border-white/10 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StGeorgeAppLogo className="w-9 h-9" />
          <div className="leading-tight">
            <div className="font-display text-base font-bold text-white tracking-tight">
              st.george
            </div>
            <div className="text-[11px] text-[#B8D8B0]">Online &amp; Mobile Banking</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCA5A5]">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline</span>
        </span>
      </header>

      {/* Main Connection Error Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white dark:bg-[#131C17] border border-[#D6DCD6] dark:border-[#24332B] rounded-[6px] shadow-[0_6px_28px_rgba(12,35,22,0.12)] p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#D71518]/10 dark:bg-[#D71518]/20 border border-[#D71518]/25 flex items-center justify-center text-[#D71518] dark:text-[#FF7A7D]">
            <WifiOff className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1C2B23] dark:text-[#ECF1ED]">
              No Internet Connection
            </h1>
            <p className="text-sm text-[#4A554F] dark:text-[#9AA8A0] leading-relaxed">
              Access to St.George Bank is restricted while you are offline. Please connect to the internet to continue using your accounts securely.
            </p>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#F7F9F7] dark:bg-[#18241D] border border-[#E2E6E2] dark:border-[#24332B] text-left space-y-2 text-xs text-[#3B4640] dark:text-[#C5D1C9]">
            <div className="flex items-center gap-2 font-semibold text-[#1C2B23] dark:text-[#ECF1ED]">
              <ShieldAlert className="w-4 h-4 text-[#D71518] dark:text-[#FF7A7D] shrink-0" />
              <span>How to reconnect</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[#5A645F] dark:text-[#9AA8A0]">
              <li>Check that Wi-Fi or mobile data is turned on.</li>
              <li>Ensure Airplane mode is switched off.</li>
              <li>This page will automatically load your banking session once your connection is restored.</li>
            </ul>
          </div>

          {retryFeedback && (
            <div className="p-3 rounded-[4px] bg-[#FFF5F5] dark:bg-[#2A1415] border border-[#F5C6C6] dark:border-[#7A2024] text-xs font-medium text-[#B41114] dark:text-[#FCA5A5]">
              {retryFeedback}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onRetry}
              disabled={isChecking}
              className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#D71518] hover:bg-[#B01013] disabled:opacity-70 rounded-[4px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isChecking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{isChecking ? 'Checking Connection...' : 'Try Again'}</span>
            </button>

            <div className="inline-flex items-center justify-center gap-2 text-xs text-[#5A645F] dark:text-[#9AA8A0]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#68AA14] dark:text-[#89CF29]" />
              <span>Waiting for internet connection to auto-load...</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
