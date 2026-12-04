import React, { useState } from 'react';
import { Download, Loader2, WifiOff, X } from 'lucide-react';
import { useActionFeedback } from '../hooks/useActionFeedback';
import { useBackHandler } from '../hooks/useNavigationHistory';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { notifySuccess, notifyError, notifyLoading } = useActionFeedback();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  useBackHandler('ios-install-guide', showIOSGuide, () => setShowIOSGuide(false));

  const handleInstallClick = async () => {
    if (installing) return;
    setInstalling(true);
    notifyLoading('Starting app installation...');
    try {
      const accepted = await install();
      if (accepted) {
        notifySuccess('St.George Bank app installed to your device.');
      } else {
        notifyError('App installation was cancelled.');
      }
    } catch {
      notifyError('Unable to install app from this browser.');
    } finally {
      setInstalling(false);
    }
  };

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={installing}
        className={`inline-flex items-center gap-1.5 rounded-[4px] bg-[#0A3B23] hover:bg-[#072B19] disabled:opacity-60 text-white font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3.5 py-2 text-xs'
        }`}
      >
        {installing ? (
          <Loader2 className="w-3.5 h-3.5 text-[#89CF29] animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5 text-[#89CF29]" />
        )}
        <span>{installing ? 'Installing...' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-[4px] border border-[#C8D4BC] dark:border-[#304537] bg-[#F4F8EF] dark:bg-[#1B2A21] hover:bg-[#E9F2DE] dark:hover:bg-[#23372B] text-[#0A3B23] dark:text-[#A3E635] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3.5 py-2 text-xs'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4">
            <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#17221C] p-5 shadow-xl border border-[#DCE6D0] dark:border-[#24322A]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#1C2B23] dark:text-[#ECF1ED]">
                  Install St.George App
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#5A645F] dark:text-[#9AA8A0] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2.5 text-sm text-[#3B4640] dark:text-[#C8D2CC] leading-relaxed">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-[4px] bg-[#0A3B23] dark:bg-[#18643B] py-2.5 text-xs font-semibold text-white hover:bg-[#072B19] dark:hover:bg-[#1E7A48] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[4px] bg-[#1C2B23] px-3 py-2 text-xs font-medium text-white shadow-lg border border-[#74B71B]">
      <WifiOff className="w-3.5 h-3.5 text-[#FDB913]" />
      <span>Offline Mode — Cached account data</span>
    </div>
  );
};
