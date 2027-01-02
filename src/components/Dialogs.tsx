import { useState } from 'react';
import { X, Github, Loader2, LayoutTemplate, FilePlus2, FolderPlus } from 'lucide-react';
import { PROJECT_TEMPLATES, ProjectTemplate } from '@/utils/templates';
import { motion } from 'motion/react';
import { useT } from '@/utils/i18n';
import { AnimatedGroup, Tilt } from '@/components/motion-primitives';
import { useThemeStore } from '@/hooks/useThemeStore';

function Shell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-white/5" aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

const inputCls =
  'w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:focus:border-[var(--volc-cyan)]';
const primaryCls =
  'flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--volc-blue)] py-2.5 text-sm font-medium text-white transition hover:bg-[#d04200] active:scale-[0.98] disabled:opacity-50';

export function NewFileDialog({ onClose, onCreate, onCreateFolder, onTemplate, initialDir = '', initialKind = 'file' }: {
  onClose: () => void;
  onCreate: (name: string) => string | null;
  onCreateFolder?: (path: string) => string | null;
  onTemplate?: (t: ProjectTemplate) => void;
  initialDir?: string;
  initialKind?: 'file' | 'folder';
}) {
  const tr = useT();
  const animations = useThemeStore((st) => st.animations);
  const [kind, setKind] = useState<'file' | 'folder'>(initialKind);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const quick = ['index.html', 'style.css', 'script.js', 'app.ts', 'data.json', 'README.md'];
  const quickFolders = ['src', 'pages', 'components', 'assets', 'utils'];
  const submit = () => {
    const base = name.trim() || (kind === 'folder' ? 'new-folder' : 'untitled.html');
    const path = initialDir ? `${initialDir}/${base}` : base;
    const err = kind === 'folder'
      ? (onCreateFolder ? onCreateFolder(path) : '不支持建文件夹')
      : onCreate(path);
    if (err) setError(err);
    else onClose();
  };
  return (
    <Shell title={kind === 'folder' ? tr('newFolder') : tr('newFile')} onClose={onClose}>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#efeee8] p-1 dark:bg-white/5" role="tablist" aria-label="新建类型">
        {([['file', tr('files'), FilePlus2], ['folder', tr('folder'), FolderPlus]] as const).map(([k, label, Icon]) => (
          <button
            key={k}
            role="tab"
            aria-selected={kind === k}
            onClick={() => { setKind(k); setError(null); }}
            className={[
              'flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition-colors',
              kind === k
                ? 'bg-white text-[#26251e] shadow-sm dark:bg-[#26251e] dark:text-[#eceade]'
                : 'text-stone-500 hover:text-stone-700 dark:text-stone-400',
            ].join(' ')}
          >
            <Icon size={15} />{label}
          </button>
        ))}
      </div>
      {initialDir && (
        <p className="mb-2 font-mono text-xs text-stone-400">{tr('location')}：{initialDir}/</p>
      )}
      <input
        value={name}
        onChange={(e) => { setName(e.target.value); setError(null); }}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder={kind === 'folder' ? '文件夹名，如 components 或 src/ui' : '文件名，如 about.html 或 src/app.js'}
        className={inputCls}
        autoFocus
      />
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(kind === 'folder' ? quickFolders : quick).map((q) => (
          <button
            key={q}
            onClick={() => setName(q)}
            className="rounded-full bg-stone-100 px-3 py-1.5 font-mono text-xs text-stone-600 transition hover:bg-stone-200 dark:bg-white/5 dark:text-stone-300 dark:hover:bg-white/10"
          >
            {q}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-stone-400">
        {kind === 'folder'
          ? <>支持嵌套路径，如 <span className="font-mono">src/components</span>，中间层级会自动建好。</>
          : <>支持用 / 建文件夹，如 <span className="font-mono">pages/about.html</span>。会按扩展名自动生成模板内容。</>}
      </p>
      <button onClick={submit} className={`${primaryCls} mt-4`}>
        {kind === 'folder' ? tr('createFolder') : tr('createFile')}
      </button>
      {onTemplate && (
        <>
          <div className="mt-6 flex items-center gap-2 text-sm font-medium">
            <LayoutTemplate size={15} className="text-[var(--volc-blue)]" />
            {tr('templateLib')}
          </div>
          <p className="mt-1 text-xs text-stone-400">{tr('templateWarn')}</p>
          <AnimatedGroup enabled={animations} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PROJECT_TEMPLATES.map((t) => (
              <Tilt key={t.id} enabled={animations} rotationFactor={5} className="h-full">
              <button
                onClick={() => onTemplate(t)}
                className="h-full w-full rounded-xl border border-[var(--volc-border-light)] p-3 text-left transition hover:border-[#cfcdc4] hover:bg-[#fafaf7] hover:shadow-[0_10px_28px_-12px_rgba(38,37,30,0.35)] active:scale-[0.98] dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5"
              >
                <span className="block text-sm font-medium">{t.name}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-stone-400">{t.desc}</span>
                <span className="mt-1.5 block font-mono text-[10px] text-stone-400">{t.files.map((f) => f.name).join(' · ')}</span>
              </button>
              </Tilt>
            ))}
          </AnimatedGroup>
        </>
      )}
    </Shell>
  );
}

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const tr = useT();
  const rows: [string, string][] = [
    ['双击 Shift', '随处搜索 / 命令面板（JetBrains 风格）'],
    ['Ctrl/⌘ + Shift + A', '查找动作（命令面板）'],
    ['Ctrl/⌘ + E', '最近文件 / 快速打开'],
    ['Ctrl/⌘ + P', '快速打开文件'],
    ['Tab', '接受补全候选（无候选时 HTML/CSS 展开 Emmet，其余缩进）'],
    ['Ctrl + Space', '唤出补全'],
    ['Ctrl/⌘ + D', '复制当前行到下一行'],
    ['Ctrl/⌘ + Y', '删除当前行'],
    ['Ctrl/⌘ + Shift + ↑/↓', '上下移动当前行'],
    ['Ctrl/⌘ + W', '扩展选区（按语法层级）'],
    ['Ctrl/⌘ + Shift + Enter', '补全语句（行尾补分号）'],
    ['Ctrl/⌘ + Alt + L', '格式化当前文件'],
    ['Shift + F6', '重命名当前文件'],
    ['Ctrl/⌘ + G', '跳到指定行'],
    ['Ctrl/⌘ + /', '注释 / 取消注释'],
    ['Alt + ↑/↓', '上下移动当前行'],
    ['Ctrl/⌘ + F', '查找'],
    ['Ctrl/⌘ + R', '替换'],
    ['Ctrl/⌘ + Shift + F', '全项目搜索 / 替换'],
    ['Alt + Insert', '新建文件 / 文件夹'],
    ['Ctrl/⌘ + Enter', '运行预览 / 运行 JS / 预览 Markdown'],
    ['Ctrl/⌘ + S', '保存（其实一直自动保存）'],
    ['Ctrl/⌘ + B', '开关文件侧边栏（手机）'],
    ['Esc', '关闭对话框 / 查找 / 收回全屏预览'],
  ];
  return (
    <Shell title={tr('shortcuts')} onClose={onClose}>
      <div className="space-y-1">
        {rows.map(([key, desc]) => (
          <div key={key} className="flex items-center justify-between gap-4 rounded-lg px-2 py-2 hover:bg-[#fafaf7] dark:hover:bg-white/5">
            <span className="text-sm text-stone-600 dark:text-stone-300">{desc}</span>
            <kbd className="shrink-0 rounded-md border border-[var(--volc-border-light)] bg-[#fafaf7] px-2 py-1 font-mono text-[11px] dark:border-[var(--volc-border-dark)] dark:bg-white/5">{key}</kbd>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-stone-400">
        手机上没有键盘也没关系：符号栏、命令面板（顶栏 ⌘ 图标）和侧边栏四个面板覆盖了全部功能。
      </p>
    </Shell>
  );
}

export function GitHubImportDialog({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (url: string, mode: 'merge' | 'replace', onProgress: (msg: string) => void) => Promise<string>;
}) {
  const tr = useT();
  const [url, setUrl] = useState('');
  const [mode, setMode] = useState<'replace' | 'merge'>('replace');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async () => {
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const message = await onImport(url.trim(), mode, setProgress);
      setDone(message);
      setTimeout(onClose, 900);
    } catch (e) {
      setError(e instanceof Error ? e.message : '导入失败');
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  return (
    <Shell title={tr('importTitle')} onClose={onClose}>
      <div className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2.5 text-xs leading-relaxed text-stone-500 dark:bg-white/5 dark:text-stone-400">
        <Github size={16} className="shrink-0" />
        {tr('importDesc')}
      </div>
      <input
        value={url}
        onChange={(e) => { setUrl(e.target.value); setError(null); }}
        onKeyDown={(e) => e.key === 'Enter' && void submit()}
        placeholder="https://github.com/owner/repo"
        className={`${inputCls} mt-3 font-mono`}
        autoFocus
        inputMode="url"
      />
      <div className="mt-3 flex gap-2">
        {([['replace', tr('replaceProject')], ['merge', tr('mergeProject')]] as const).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={[
              'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              mode === m
                ? 'bg-[#26251e] text-[#f7f7f4] dark:bg-[#eceade] dark:text-[#26251e]'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-white/5 dark:text-stone-300',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>
      {progress && <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">{progress}</p>}
      {error && <p className="mt-3 text-xs leading-relaxed text-red-500">{error}</p>}
      {done && <p className="mt-3 text-xs text-green-600 dark:text-green-400">{done}</p>}
      <p className="mt-3 text-xs leading-relaxed text-stone-400">
        只导入文本文件（单个 ≤512 KB、最多 200 个），自动跳过 node_modules、dist 等目录和图片等二进制文件。
      </p>
      <button onClick={() => void submit()} disabled={busy || !url.trim()} className={`${primaryCls} mt-4`}>
        {busy && <Loader2 size={16} className="animate-spin" />}
        {busy ? tr('importing') : tr('importBtn')}
      </button>
    </Shell>
  );
}
