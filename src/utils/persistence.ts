import { INITIAL_BANKING_STATE } from '../data/initialBankingData';
import { BankingState } from '../types/banking';

export const STORAGE_KEY = 'stgeorge_james_scotman_v3';
export const THEME_STORAGE_KEY = 'stgeorge_theme_mode';
const LEGACY_STORAGE_KEYS: string[] = [];
const WINDOW_NAME_PREFIX = 'SG_BANK_STATE_V3:';
const IDB_NAME = 'stgeorge-bank-persistence';
const IDB_STORE = 'banking_state';
const IDB_KEY = 'primary_v3';

function mergeWithInitialState(parsed: unknown): BankingState | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const raw = parsed as Partial<BankingState>;

  const mergedAccounts =
    Array.isArray(raw.accounts) && raw.accounts.length > 0
      ? raw.accounts.map((acc) => {
          const fallback =
            INITIAL_BANKING_STATE.accounts.find((a) => a.id === acc.id) ||
            INITIAL_BANKING_STATE.accounts[0];
          return {
            ...fallback,
            ...acc,
          };
        })
      : INITIAL_BANKING_STATE.accounts;

  return {
    ...INITIAL_BANKING_STATE,
    ...raw,
    accounts: mergedAccounts,
    transactions: Array.isArray(raw.transactions)
      ? raw.transactions
      : INITIAL_BANKING_STATE.transactions,
    payees: Array.isArray(raw.payees) ? raw.payees : INITIAL_BANKING_STATE.payees,
    messages: Array.isArray(raw.messages) ? raw.messages : INITIAL_BANKING_STATE.messages,
    cardlessCashCodes: Array.isArray(raw.cardlessCashCodes) ? raw.cardlessCashCodes : [],
    digitalCard: {
      ...INITIAL_BANKING_STATE.digitalCard,
      ...(raw.digitalCard && typeof raw.digitalCard === 'object' ? raw.digitalCard : {}),
    },
    travelNotice: typeof raw.travelNotice === 'boolean' ? raw.travelNotice : false,
    sentInvitations: Array.isArray(raw.sentInvitations) ? raw.sentInvitations : [],
    supportMessages: Array.isArray(raw.supportMessages) ? raw.supportMessages : [],
    themeMode:
      raw.themeMode === 'light' || raw.themeMode === 'dark' || raw.themeMode === 'system'
        ? raw.themeMode
        : readSavedThemeFallback(),
  };
}

function readSavedThemeFallback(): BankingState['themeMode'] {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // ignore storage read error
  }
  return INITIAL_BANKING_STATE.themeMode || 'light';
}

function readFromLocalStorage(): BankingState | null {
  try {
    const keysToTry = [STORAGE_KEY, ...LEGACY_STORAGE_KEYS];
    for (const key of keysToTry) {
      const saved = window.localStorage.getItem(key);
      if (saved) {
        const merged = mergeWithInitialState(JSON.parse(saved));
        if (merged) {
          if (key !== STORAGE_KEY) {
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore migration write failure
            }
          }
          return merged;
        }
      }
    }
  } catch {
    // localStorage blocked or parse error
  }
  return null;
}

function readFromWindowName(): BankingState | null {
  try {
    if (typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      const jsonStr = window.name.slice(WINDOW_NAME_PREFIX.length);
      return mergeWithInitialState(JSON.parse(jsonStr));
    }
  } catch {
    // ignore window.name parse error
  }
  return null;
}

export function loadInitialBankingStateSync(): {
  state: BankingState;
  fromStorage: boolean;
} {
  const fromLS = readFromLocalStorage();
  if (fromLS) {
    return { state: fromLS, fromStorage: true };
  }

  const fromWindow = readFromWindowName();
  if (fromWindow) {
    return { state: fromWindow, fromStorage: true };
  }

  return {
    state: {
      ...INITIAL_BANKING_STATE,
      themeMode: readSavedThemeFallback(),
    },
    fromStorage: false,
  };
}

function openPersistenceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadBankingStateFromIndexedDB(): Promise<BankingState | null> {
  try {
    const db = await openPersistenceDb();
    return await new Promise<BankingState | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        resolve(mergeWithInitialState(req.result));
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export function saveBankingStateSync(state: BankingState): void {
  const serialized = JSON.stringify(state);

  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    if (state.themeMode) {
      window.localStorage.setItem(THEME_STORAGE_KEY, state.themeMode);
    }
  } catch {
    // ignore if localStorage is restricted
  }

  try {
    window.name = `${WINDOW_NAME_PREFIX}${serialized}`;
  } catch {
    // ignore window.name error
  }
}

export async function saveBankingStateToIndexedDB(state: BankingState): Promise<void> {
  try {
    const db = await openPersistenceDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore IndexedDB failures
  }
}
