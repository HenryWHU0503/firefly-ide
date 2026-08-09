import { create } from 'zustand';
import { loadSettings, loadTheme, saveSettings, saveTheme } from '@/utils/storage';

interface ThemeState {
  isDark: boolean;
  fontSize: number;
  _hydrated: boolean;
  toggleTheme: () => void;
  setDark: (value: boolean) => void;
  setFontSize: (size: number) => void;
}

const prefersDark = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

function clampFontSize(size: number): number {
  return Math.max(12, Math.min(20, size));
}

const savedTheme = loadTheme();
const savedSettings = loadSettings();

export const useThemeStore = create<ThemeState>()((set) => ({
  isDark: savedTheme?.isDark ?? prefersDark(),
  fontSize: clampFontSize(savedSettings?.fontSize ?? 14),
  _hydrated: true,
  toggleTheme: () =>
    set((state) => {
      const next = !state.isDark;
      saveTheme({ isDark: next });
      return { isDark: next };
    }),
  setDark: (value) =>
    set(() => {
      saveTheme({ isDark: value });
      return { isDark: value };
    }),
  setFontSize: (size) =>
    set(() => {
      const clamped = clampFontSize(size);
      saveSettings({ fontSize: clamped });
      return { fontSize: clamped };
    }),
}));
