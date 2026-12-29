import { create } from 'zustand';
import { EditorSettings, ThemeMode, loadSettings, saveSettings } from '@/utils/storage';
import { loadCodeFont } from '@/utils/fonts';

interface ThemeState extends EditorSettings {
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setFontSize: (size: number) => void;
  setTabSize: (size: number) => void;
  setWordWrap: (wrap: boolean) => void;
  setAutoPreview: (auto: boolean) => void;
  setMinimap: (on: boolean) => void;
  setFontFamily: (id: string) => void;
  setFontWeight: (weight: number) => void;
  setSetting: (patch: Partial<EditorSettings>) => void;
}

const media = typeof window !== 'undefined'
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null;

function resolveDark(mode: ThemeMode): boolean {
  return mode === 'dark' || (mode === 'system' && !!media?.matches);
}

const initial = loadSettings();
if (typeof window !== 'undefined') loadCodeFont(initial.fontFamily);

export const useThemeStore = create<ThemeState>()((set, get) => {
  const persist = () => {
    const s = get();
    saveSettings({
      themeMode: s.themeMode, fontSize: s.fontSize, tabSize: s.tabSize,
      wordWrap: s.wordWrap, autoPreview: s.autoPreview, minimap: s.minimap,
      fontFamily: s.fontFamily, fontWeight: s.fontWeight,
      githubToken: s.githubToken, githubRepo: s.githubRepo,
      aiEndpoint: s.aiEndpoint, aiKey: s.aiKey, aiModel: s.aiModel,
      ligatures: s.ligatures, lineHeight: s.lineHeight,
      language: s.language, animations: s.animations,
    });
  };
  media?.addEventListener?.('change', () => {
    if (get().themeMode === 'system') set({ isDark: resolveDark('system') });
  });
  return {
    ...initial,
    isDark: resolveDark(initial.themeMode),
    setThemeMode: (mode) => { set({ themeMode: mode, isDark: resolveDark(mode) }); persist(); },
    toggleTheme: () => get().setThemeMode(get().isDark ? 'light' : 'dark'),
    setFontSize: (size) => { set({ fontSize: Math.max(12, Math.min(22, size)) }); persist(); },
    setTabSize: (size) => { set({ tabSize: size === 4 ? 4 : 2 }); persist(); },
    setWordWrap: (wrap) => { set({ wordWrap: wrap }); persist(); },
    setAutoPreview: (auto) => { set({ autoPreview: auto }); persist(); },
    setMinimap: (on) => { set({ minimap: on }); persist(); },
    setFontFamily: (id) => { loadCodeFont(id); set({ fontFamily: id }); persist(); },
    setFontWeight: (weight) => { set({ fontWeight: Math.max(300, Math.min(700, weight)) }); persist(); },
    setSetting: (patch) => { set(patch); persist(); },
  };
});
