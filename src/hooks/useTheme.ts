import { useEffect, useState } from 'react';
import { ThemeMode } from '../types/banking';
import { THEME_STORAGE_KEY } from '../utils/persistence';

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(mode: ThemeMode, systemDark: boolean): 'light' | 'dark' {
  if (mode === 'system') return systemDark ? 'dark' : 'light';
  return mode;
}

export function useSystemDarkMode(): boolean {
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(media.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemDark(e.matches);
    };

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }

    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  return systemDark;
}

export function useSyncDocumentTheme(themeMode: ThemeMode = 'light'): 'light' | 'dark' {
  const systemDark = useSystemDarkMode();
  const resolved = resolveTheme(themeMode, systemDark);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = resolved === 'dark';

    root.classList.toggle('dark', isDark);
    root.style.colorScheme = resolved;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore storage errors
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0F1713' : '#74B71B');
    }
  }, [themeMode, resolved]);

  return resolved;
}
