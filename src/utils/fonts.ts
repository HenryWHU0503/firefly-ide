export interface CodeFont {
  id: string;
  name: string;
  family: string;
  /** fontsource package slug; null = system stack, nothing to load */
  pkg: string | null;
  weights: number[];
  note: string;
  noteHant: string;
  noteEn: string;
}

export const CODE_FONTS: CodeFont[] = [
  { id: 'maple', name: 'Maple Mono', family: "'Maple Mono'", pkg: 'maple-mono', weights: [300, 400, 500, 600, 700], note: '圆润中文友好，默认', noteHant: '圓潤中文友好，預設', noteEn: 'Rounded, CJK-friendly, default' },
  { id: 'jetbrains', name: 'JetBrains Mono', family: "'JetBrains Mono'", pkg: 'jetbrains-mono', weights: [300, 400, 500, 600, 700], note: 'IDE 经典，字形清晰', noteHant: 'IDE 經典，字形清晰', noteEn: 'IDE classic, crisp glyphs' },
  { id: 'fira', name: 'Fira Code', family: "'Fira Code'", pkg: 'fira-code', weights: [300, 400, 500, 600, 700], note: '连字出名', noteHant: '連字出名', noteEn: 'Famous for ligatures' },
  { id: 'cascadia', name: 'Cascadia Code', family: "'Cascadia Code'", pkg: 'cascadia-code', weights: [300, 400, 500, 600, 700], note: '微软出品，终端风', noteHant: '微軟出品，終端風', noteEn: 'By Microsoft, terminal feel' },
  { id: 'plex', name: 'IBM Plex Mono', family: "'IBM Plex Mono'", pkg: 'ibm-plex-mono', weights: [300, 400, 500, 600, 700], note: '人文气质', noteHant: '人文氣質', noteEn: 'Humanist character' },
  { id: 'source', name: 'Source Code Pro', family: "'Source Code Pro'", pkg: 'source-code-pro', weights: [300, 400, 500, 600, 700], note: 'Adobe 老牌', noteHant: 'Adobe 老牌', noteEn: 'Adobe veteran' },
  { id: 'space', name: 'Space Mono', family: "'Space Mono'", pkg: 'space-mono', weights: [400, 700], note: '复古打字机味', noteHant: '復古打字機味', noteEn: 'Retro typewriter vibe' },
  { id: 'system', name: '系统等宽', family: 'ui-monospace', pkg: null, weights: [400, 700], note: '不下载，最快', noteHant: '不下載，最快', noteEn: 'No download, fastest' },
];

export function fontById(id: string): CodeFont {
  return CODE_FONTS.find((f) => f.id === id) ?? CODE_FONTS[0];
}

export function fontStack(id: string): string {
  const font = fontById(id);
  return `${font.family}, ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", "Noto Sans SC", monospace`;
}

const loaded = new Set<string>();

/** Load a code font's weights from jsDelivr (Fontsource). Cached per session;
 *  the service worker runtime-caches them for offline use afterwards. */
export function loadCodeFont(id: string): void {
  const font = fontById(id);
  if (!font.pkg || loaded.has(font.id)) return;
  loaded.add(font.id);
  for (const weight of font.weights) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://cdn.jsdelivr.net/npm/@fontsource/${font.pkg}@5/${weight}.css`;
    document.head.appendChild(link);
  }
}
