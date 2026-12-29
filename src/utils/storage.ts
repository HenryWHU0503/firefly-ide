import type { StateStorage } from 'zustand/middleware';

const SETTINGS_KEY = 'mobile-ide:settings-v2';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface EditorSettings {
  themeMode: ThemeMode;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  autoPreview: boolean;
  minimap: boolean;
  fontFamily: string;
  fontWeight: number;
  githubToken: string;
  githubRepo: string;
  aiEndpoint: string;
  aiKey: string;
  aiModel: string;
  ligatures: boolean;
  lineHeight: number;
  language: 'zh-Hans' | 'zh-Hant' | 'en';
  animations: boolean;
}

export const defaultSettings: EditorSettings = {
  themeMode: 'system',
  fontSize: 14,
  tabSize: 2,
  wordWrap: false,
  autoPreview: true,
  minimap: false,
  fontFamily: 'maple',
  fontWeight: 400,
  githubToken: '',
  githubRepo: '',
  aiEndpoint: 'https://api.openai.com/v1',
  aiKey: '',
  aiModel: 'gpt-4o-mini',
  ligatures: true,
  language: 'zh-Hans',
  animations: true,
  lineHeight: 1.6,
};

export function loadSettings(): EditorSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...defaultSettings, ...(JSON.parse(raw) as Partial<EditorSettings>) };
    // Migrate v1 keys
    const theme = JSON.parse(localStorage.getItem('mobile-ide:theme') ?? 'null') as { isDark?: boolean } | null;
    const old = JSON.parse(localStorage.getItem('mobile-ide:settings') ?? 'null') as { fontSize?: number } | null;
    return {
      ...defaultSettings,
      themeMode: theme ? (theme.isDark ? 'dark' : 'light') : 'system',
      fontSize: old?.fontSize ?? defaultSettings.fontSize,
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: EditorSettings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* quota */ }
}

/**
 * localStorage adapter that debounces writes: typing no longer serializes the
 * whole project on every keystroke. Flushes on page hide / unload.
 */
export function debouncedStorage(delayMs = 600, onFlush?: () => void): StateStorage {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: [string, string] | null = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pending) return;
    try { localStorage.setItem(pending[0], pending[1]); } catch { /* quota exceeded */ }
    pending = null;
    onFlush?.();
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }
  return {
    getItem: (name) => localStorage.getItem(name),
    setItem: (name, value) => {
      pending = [name, value];
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, delayMs);
    },
    removeItem: (name) => localStorage.removeItem(name),
  };
}
