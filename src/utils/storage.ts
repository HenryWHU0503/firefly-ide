import { EditorFile } from '@/utils/fileHelpers';

const FILES_KEY = 'mobile-ide:files';
const THEME_KEY = 'mobile-ide:theme';
const SETTINGS_KEY = 'mobile-ide:settings';

export interface ThemeSettings {
  isDark: boolean;
}

export interface EditorSettings {
  fontSize: number;
}

export function loadFiles(): EditorFile[] | null {
  try {
    const raw = localStorage.getItem(FILES_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as EditorFile[];
  } catch {
    return null;
  }
}

export function saveFiles(files: EditorFile[]): void {
  try {
    localStorage.setItem(FILES_KEY, JSON.stringify(files));
  } catch {
    // Ignore storage errors (e.g. quota exceeded)
  }
}

export function loadTheme(): ThemeSettings | null {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ThemeSettings;
  } catch {
    return null;
  }
}

export function saveTheme(settings: ThemeSettings): void {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): EditorSettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as EditorSettings;
  } catch {
    return null;
  }
}

export function saveSettings(settings: EditorSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}
