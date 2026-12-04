import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';

interface BackHandlerEntry {
  id: string;
  onBack: () => void;
}

interface NavigationHistoryContextValue {
  registerHandler: (id: string, onBack: () => void) => void;
  unregisterHandler: (id: string) => void;
  updateHandler: (id: string, onBack: () => void) => void;
}

const NavigationHistoryContext = createContext<NavigationHistoryContextValue | null>(null);

interface HistoryNavState {
  sgNav: true;
  depth: number;
}

function isHistoryNavState(state: unknown): state is HistoryNavState {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as Partial<HistoryNavState>).sgNav === true &&
    typeof (state as Partial<HistoryNavState>).depth === 'number'
  );
}

export function NavigationHistoryProvider({ children }: { children: React.ReactNode }) {
  const handlersRef = useRef<BackHandlerEntry[]>([]);
  const browserDepthRef = useRef<number>(0);
  const ignorePopCountRef = useRef<number>(0);
  const syncScheduledRef = useRef<boolean>(false);

  const syncHistoryNow = useCallback(() => {
    syncScheduledRef.current = false;
    const targetDepth = handlersRef.current.length;
    const currentDepth = browserDepthRef.current;

    if (targetDepth > currentDepth) {
      for (let d = currentDepth + 1; d <= targetDepth; d++) {
        try {
          window.history.pushState({ sgNav: true, depth: d } satisfies HistoryNavState, '');
        } catch {
          // ignore restricted history environments
        }
      }
      browserDepthRef.current = targetDepth;
    } else if (targetDepth < currentDepth) {
      const delta = targetDepth - currentDepth;
      ignorePopCountRef.current += 1;
      browserDepthRef.current = targetDepth;
      try {
        window.history.go(delta);
      } catch {
        ignorePopCountRef.current = Math.max(0, ignorePopCountRef.current - 1);
      }
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (syncScheduledRef.current) return;
    syncScheduledRef.current = true;
    queueMicrotask(syncHistoryNow);
  }, [syncHistoryNow]);

  useEffect(() => {
    try {
      window.history.replaceState({ sgNav: true, depth: 0 } satisfies HistoryNavState, '');
    } catch {
      // ignore restricted history environments
    }
    browserDepthRef.current = 0;

    const handlePopState = (event: PopStateEvent) => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }

      const nextDepth = isHistoryNavState(event.state)
        ? Math.max(0, event.state.depth)
        : Math.max(0, browserDepthRef.current - 1);

      const prevDepth = browserDepthRef.current;
      browserDepthRef.current = nextDepth;

      if (nextDepth < prevDepth) {
        const stepsBack = prevDepth - nextDepth;
        for (let i = 0; i < stepsBack; i++) {
          const top = handlersRef.current[handlersRef.current.length - 1];
          if (top) {
            handlersRef.current.pop();
            top.onBack();
          }
        }
      } else if (nextDepth > handlersRef.current.length) {
        const delta = handlersRef.current.length - nextDepth;
        ignorePopCountRef.current += 1;
        browserDepthRef.current = handlersRef.current.length;
        try {
          window.history.go(delta);
        } catch {
          ignorePopCountRef.current = Math.max(0, ignorePopCountRef.current - 1);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const registerHandler = useCallback(
    (id: string, onBack: () => void) => {
      const existingIdx = handlersRef.current.findIndex((h) => h.id === id);
      if (existingIdx !== -1) {
        handlersRef.current[existingIdx].onBack = onBack;
      } else {
        handlersRef.current.push({ id, onBack });
        scheduleSync();
      }
    },
    [scheduleSync]
  );

  const unregisterHandler = useCallback(
    (id: string) => {
      const idx = handlersRef.current.findIndex((h) => h.id === id);
      if (idx !== -1) {
        handlersRef.current.splice(idx, 1);
        scheduleSync();
      }
    },
    [scheduleSync]
  );

  const updateHandler = useCallback((id: string, onBack: () => void) => {
    const entry = handlersRef.current.find((h) => h.id === id);
    if (entry) {
      entry.onBack = onBack;
    }
  }, []);

  return (
    <NavigationHistoryContext.Provider
      value={{ registerHandler, unregisterHandler, updateHandler }}
    >
      {children}
    </NavigationHistoryContext.Provider>
  );
}

export function useBackHandler(id: string, active: boolean, onBack: () => void) {
  const ctx = useContext(NavigationHistoryContext);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!ctx) return;
    if (active) {
      ctx.registerHandler(id, () => onBackRef.current());
      return () => {
        ctx.unregisterHandler(id);
      };
    }
    ctx.unregisterHandler(id);
    return undefined;
  }, [ctx, id, active]);
}
