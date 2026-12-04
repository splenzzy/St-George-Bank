import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useConnectionGuard(onReconnect?: () => void) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isChecking, setIsChecking] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);
  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;
  const checkingRef = useRef(false);
  const onReconnectRef = useRef(onReconnect);
  onReconnectRef.current = onReconnect;

  const markOnline = useCallback(() => {
    const wasOffline = !isOnlineRef.current;
    isOnlineRef.current = true;
    setIsOnline(true);
    setRetryFeedback(null);
    if (wasOffline) {
      onReconnectRef.current?.();
    }
  }, []);

  const markOffline = useCallback((feedback?: string) => {
    isOnlineRef.current = false;
    setIsOnline(false);
    if (feedback) {
      setRetryFeedback(feedback);
    }
  }, []);

  const checkConnection = useCallback(
    async (manual = false): Promise<boolean> => {
      if (checkingRef.current) return isOnlineRef.current;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        markOffline(
          manual
            ? 'No internet connection detected. Please check your Wi-Fi or mobile data.'
            : undefined
        );
        return false;
      }

      checkingRef.current = true;
      if (manual) {
        setIsChecking(true);
        setRetryFeedback(null);
      }

      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch(`/api/health?_t=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (res.ok || res.status < 500) {
          markOnline();
          return true;
        }
        if (manual && !navigator.onLine) {
          markOffline('Still unable to connect to the internet. Waiting to reconnect...');
          return false;
        }
        return isOnlineRef.current;
      } catch {
        // A TypeError or network error when offline/unreachable confirms lack of connectivity
        markOffline(
          manual
            ? 'Still no internet connection. This page will automatically load once reconnected.'
            : undefined
        );
        return false;
      } finally {
        window.clearTimeout(timer);
        checkingRef.current = false;
        if (manual) {
          setIsChecking(false);
        }
      }
    },
    [markOffline, markOnline]
  );

  useEffect(() => {
    const handleOnline = () => {
      void checkConnection(false);
    };

    const handleOffline = () => {
      markOffline();
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkConnection(false);
      }
    };

    // Initial check on mount in case app booted from service-worker cache while offline
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      markOffline();
    } else {
      void checkConnection(false);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [checkConnection, markOffline]);

  // While offline, automatically poll every 3.5s so the app auto-loads as soon as internet returns
  useEffect(() => {
    if (isOnline) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkConnection(false);
      }
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isOnline, checkConnection]);

  return {
    isOnline,
    isChecking,
    retryFeedback,
    checkConnection,
  };
}

export function useOnlineStatus() {
  const { isOnline } = useConnectionGuard();
  return isOnline;
}
