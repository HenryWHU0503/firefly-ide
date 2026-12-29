import { useEffect, useRef, useState } from 'react';
import { X, RefreshCw, Share2, Smartphone, Tablet, Monitor, Maximize, Minimize2, Expand, Terminal, Check } from 'lucide-react';
import { useT } from '@/utils/i18n';

export interface ConsoleEntry {
  level: string;
  text: string;
  time: number;
}

interface PreviewPanelProps {
  documentHtml: string;
  entryName: string;
  reloadKey: number;
  onRefresh: () => void;
  onClose: () => void;
  onShare: () => Promise<string>;
  expanded: boolean;
  onToggleExpand: () => void;
}

type Device = 'phone' | 'tablet' | 'desktop' | 'full';
const DEVICE_WIDTH: Record<Device, string> = {
  phone: '390px',
  tablet: '768px',
  desktop: '1280px',
  full: '100%',
};

export default function PreviewPanel({ documentHtml, entryName, reloadKey, onRefresh, onClose, onShare, expanded, onToggleExpand }: PreviewPanelProps) {
  const t = useT();
  const [device, setDevice] = useState<Device>('full');
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Console bridge messages come from the sandboxed iframe (origin "null"),
  // so validate by source window identity instead of origin.
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const data = e.data as { __mideConsole?: boolean; level?: string; text?: string };
      if (!data?.__mideConsole) return;
      setEntries((prev) => [...prev.slice(-99), { level: data.level ?? 'log', text: data.text ?? '', time: Date.now() }]);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  useEffect(() => { setEntries([]); }, [reloadKey]);

  const handleShare = async () => {
    const link = await onShare();
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('复制这个预览链接（整个项目都编码在链接里，无需服务器）：', link);
    }
  };

  const deviceBtn = (d: Device, Icon: typeof Smartphone, label: string) => (
    <button
      onClick={() => setDevice(d)}
      className={[
        'flex h-9 w-9 items-center justify-center rounded-md transition-colors',
        device === d
          ? 'bg-[var(--volc-blue)]/10 text-[var(--volc-blue)] dark:bg-[var(--volc-cyan)]/10 dark:text-[var(--volc-cyan)]'
          : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5',
      ].join(' ')}
      aria-label={label}
      title={label}
    >
      <Icon size={16} />
    </button>
  );

  const errorCount = entries.filter((e) => e.level === 'error').length;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white dark:bg-[#1e1d18]">
      <div className="glass flex h-11 shrink-0 items-center gap-1 border-b border-[var(--volc-border-light)] px-2 dark:border-[var(--volc-border-dark)]">
        <span className="mr-1 max-w-[30%] truncate text-sm font-medium" title={entryName}>
          预览 · {entryName}
        </span>
        <div className="hidden items-center gap-0.5 sm:flex">
          {deviceBtn('phone', Smartphone, '手机宽度 390')}
          {deviceBtn('tablet', Tablet, '平板宽度 768')}
          {deviceBtn('desktop', Monitor, '桌面宽度 1280')}
          {deviceBtn('full', Maximize, '全宽')}
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <button
            onClick={() => setConsoleOpen((v) => !v)}
            className={[
              'relative flex h-9 items-center gap-1 rounded-md px-2 text-xs transition-colors',
              consoleOpen
                ? 'bg-[var(--volc-blue)]/10 text-[var(--volc-blue)] dark:bg-[var(--volc-cyan)]/10 dark:text-[var(--volc-cyan)]'
                : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5',
            ].join(' ')}
            aria-label={t('console')}
          >
            <Terminal size={16} />
            {entries.length > 0 && (
              <span className={errorCount ? 'font-semibold text-red-500' : ''}>{entries.length}</span>
            )}
          </button>
          <button
            onClick={handleShare}
            className="flex h-9 items-center gap-1 rounded-md px-2 text-xs text-stone-500 transition-colors hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5"
            aria-label={t('shareLink')}
            title={t('shareLink')}
          >
            {copied ? <Check size={16} className="text-green-500" /> : <Share2 size={16} />}
            <span className="hidden sm:inline">{copied ? '已复制' : '分享'}</span>
          </button>
          <button
            onClick={onRefresh}
            className="flex h-9 w-9 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5"
            aria-label={t('refresh')}
            title={t('refresh')}
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={onToggleExpand}
            className={[
              'flex h-9 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors',
              expanded
                ? 'bg-[var(--volc-blue)] text-white hover:bg-[#d04200]'
                : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5',
            ].join(' ')}
            aria-label={expanded ? t('collapse') : t('fullscreen')}
            title={expanded ? `${t('collapse')} (Esc)` : t('fullscreen')}
          >
            {expanded ? <Minimize2 size={15} /> : <Expand size={15} />}
            <span className="hidden sm:inline">{expanded ? t('collapse') : t('fullscreen')}</span>
          </button>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5"
            aria-label={t('closePreview')}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 justify-center overflow-auto bg-stone-100 dark:bg-black/40">
        <iframe
          ref={iframeRef}
          key={reloadKey}
          title="preview"
          srcDoc={documentHtml}
          className="h-full border-0 bg-white shadow-sm transition-[width] duration-300"
          style={{ width: DEVICE_WIDTH[device], maxWidth: '100%' }}
          sandbox="allow-scripts allow-modals allow-forms allow-popups allow-downloads"
        />
      </div>

      {consoleOpen && (
        <div className="flex max-h-[35%] shrink-0 flex-col border-t border-[var(--volc-border-light)] bg-[#26251e] text-stone-200 dark:border-[var(--volc-border-dark)]">
          <div className="flex h-8 shrink-0 items-center justify-between px-3 text-xs text-stone-400">
            <span>控制台</span>
            <button onClick={() => setEntries([])} className="rounded px-2 py-1 hover:bg-white/10">{t('clearConsole')}</button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2 font-mono text-xs leading-relaxed">
            {entries.length === 0 && <p className="py-2 text-stone-500">{t('consoleEmpty')}</p>}
            {entries.map((e, i) => (
              <div
                key={i}
                className={[
                  'whitespace-pre-wrap break-all border-b border-white/5 py-1',
                  e.level === 'error' ? 'text-red-400' : e.level === 'warn' ? 'text-amber-300' : '',
                ].join(' ')}
              >
                {e.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
