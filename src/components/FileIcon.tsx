import { basename } from '@/utils/fileHelpers';

interface IconSpec { glyph: string; bg: string; fg: string }

const BY_EXT: Record<string, IconSpec> = {
  html: { glyph: '</>', bg: '#fde8dd', fg: '#d04200' },
  htm: { glyph: '</>', bg: '#fde8dd', fg: '#d04200' },
  css: { glyph: '#', bg: '#dbeafe', fg: '#1d4ed8' },
  scss: { glyph: '#', bg: '#fce7f3', fg: '#be185d' },
  less: { glyph: '#', bg: '#e0e7ff', fg: '#4338ca' },
  js: { glyph: 'JS', bg: '#fef08a', fg: '#713f12' },
  mjs: { glyph: 'JS', bg: '#fef08a', fg: '#713f12' },
  cjs: { glyph: 'JS', bg: '#fef08a', fg: '#713f12' },
  jsx: { glyph: '⚛', bg: '#cffafe', fg: '#0e7490' },
  ts: { glyph: 'TS', bg: '#bfdbfe', fg: '#1e40af' },
  tsx: { glyph: '⚛', bg: '#bfdbfe', fg: '#1e40af' },
  json: { glyph: '{}', bg: '#fef3c7', fg: '#92400e' },
  md: { glyph: 'M↓', bg: '#e7e5e4', fg: '#44403c' },
  markdown: { glyph: 'M↓', bg: '#e7e5e4', fg: '#44403c' },
  py: { glyph: 'Py', bg: '#dbeafe', fg: '#b45309' },
  java: { glyph: '☕', bg: '#fee2e2', fg: '#b91c1c' },
  c: { glyph: 'C', bg: '#e0e7ff', fg: '#3730a3' },
  cpp: { glyph: 'C+', bg: '#e0e7ff', fg: '#3730a3' },
  h: { glyph: 'H', bg: '#ede9fe', fg: '#5b21b6' },
  go: { glyph: 'Go', bg: '#cffafe', fg: '#155e75' },
  rs: { glyph: 'Rs', bg: '#ffedd5', fg: '#9a3412' },
  php: { glyph: 'php', bg: '#e0e7ff', fg: '#4338ca' },
  vue: { glyph: 'V', bg: '#dcfce7', fg: '#15803d' },
  svg: { glyph: '◇', bg: '#fef9c3', fg: '#a16207' },
  png: { glyph: '▣', bg: '#dcfce7', fg: '#166534' },
  jpg: { glyph: '▣', bg: '#dcfce7', fg: '#166534' },
  jpeg: { glyph: '▣', bg: '#dcfce7', fg: '#166534' },
  gif: { glyph: '▣', bg: '#dcfce7', fg: '#166534' },
  webp: { glyph: '▣', bg: '#dcfce7', fg: '#166534' },
  yml: { glyph: 'Y', bg: '#fee2e2', fg: '#991b1b' },
  yaml: { glyph: 'Y', bg: '#fee2e2', fg: '#991b1b' },
  toml: { glyph: 'T', bg: '#ffedd5', fg: '#9a3412' },
  xml: { glyph: '<>', bg: '#ffedd5', fg: '#c2410c' },
  sh: { glyph: '$_', bg: '#26251e', fg: '#9fc9a2' },
  txt: { glyph: '≡', bg: '#f5f5f4', fg: '#57534e' },
  lock: { glyph: '🔒', bg: '#f5f5f4', fg: '#57534e' },
};

const BY_NAME: Record<string, IconSpec> = {
  'package.json': { glyph: '📦', bg: '#fee2e2', fg: '#b91c1c' },
  '.gitignore': { glyph: 'git', bg: '#ffedd5', fg: '#c2410c' },
  'readme.md': { glyph: '📖', bg: '#dbeafe', fg: '#1d4ed8' },
  license: { glyph: '§', bg: '#fef3c7', fg: '#92400e' },
  dockerfile: { glyph: '🐳', bg: '#dbeafe', fg: '#0369a1' },
  'manifest.webmanifest': { glyph: 'PWA', bg: '#ede9fe', fg: '#6d28d9' },
};

export default function FileIcon({ name, size = 18 }: { name: string; size?: number }) {
  const base = basename(name).toLowerCase();
  const ext = base.includes('.') ? base.split('.').pop()! : '';
  const spec = BY_NAME[base] ?? BY_EXT[ext] ?? { glyph: '·', bg: '#f5f5f4', fg: '#78716c' };
  return (
    <span
      aria-hidden
      className="flex shrink-0 select-none items-center justify-center rounded-[5px] font-mono font-bold leading-none"
      style={{
        width: size,
        height: size,
        backgroundColor: spec.bg,
        color: spec.fg,
        fontSize: spec.glyph.length > 2 ? size * 0.34 : size * 0.44,
      }}
    >
      {spec.glyph}
    </span>
  );
}
