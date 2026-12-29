import { useMemo, useState } from 'react';
import { Search, AlertCircle, AlertTriangle, History, Trash2, RotateCcw, Camera } from 'lucide-react';
import { EditorFile, basename } from '@/utils/fileHelpers';
import { FileDiagnostic } from '@/utils/diagnostics';
import { Snapshot } from '@/utils/history';
import { useT } from '@/utils/i18n';

const inputCls =
  'w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2.5 text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:focus:border-[var(--volc-cyan)]';

/** Search text across every file in the project; click a hit to jump there. */
export function SearchPanel({ files, onJump, onReplaceAll }: {
  files: EditorFile[];
  onJump: (fileId: string, pos: number) => void;
  onReplaceAll: (query: string, replacement: string) => number;
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: { file: EditorFile; line: number; text: string; pos: number }[] = [];
    for (const file of files) {
      const lines = file.content.split('\n');
      let offset = 0;
      lines.forEach((text, i) => {
        const idx = text.toLowerCase().indexOf(q);
        if (idx !== -1 && out.length < 200) {
          out.push({ file, line: i + 1, text: text.trim(), pos: offset + idx });
        }
        offset += text.length + 1;
      });
    }
    return out;
  }, [files, query]);

  return (
    <div className="flex h-full flex-col p-3">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchAll')}
          className={`${inputCls} pl-9`}
          autoFocus
        />
      </div>
      <div className="mt-2 flex gap-1.5">
        <input
          value={replacement}
          onChange={(e) => { setReplacement(e.target.value); setConfirmReplace(false); }}
          placeholder={t('replaceWith')}
          className={`${inputCls} min-w-0 flex-1`}
        />
        <button
          disabled={query.trim().length < 2 || results.length === 0}
          onClick={() => {
            if (!confirmReplace) { setConfirmReplace(true); return; }
            onReplaceAll(query.trim(), replacement);
            setConfirmReplace(false);
          }}
          className={`shrink-0 rounded-lg px-3 text-sm font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
            confirmReplace ? 'bg-red-500 text-white' : 'bg-[var(--volc-blue)] text-white hover:bg-[#d04200]'
          }`}
        >
          {confirmReplace ? t('confirmReplace') : t('replaceAll')}
        </button>
      </div>
      <p className="mt-2 text-xs text-stone-400">
        {query.trim().length < 2 ? '输入至少 2 个字符' : `${results.length} 处匹配（不区分大小写）`}
      </p>
      <div className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {results.map((r, i) => (
          <button
            key={i}
            onClick={() => onJump(r.file.id, r.pos)}
            className="w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#efeee8] dark:hover:bg-white/5"
          >
            <span className="block truncate font-mono text-xs text-stone-700 dark:text-stone-200">{r.text}</span>
            <span className="mt-0.5 block text-[11px] text-stone-400">{r.file.name} · 第 {r.line} 行</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProblemsPanel({ diagnostics, onJump }: { diagnostics: FileDiagnostic[]; onJump: (fileId: string, pos: number) => void }) {
  const t = useT();
  if (diagnostics.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-stone-400">
        <span className="text-3xl">✓</span>
        <p className="text-sm">{t('noProblems')}</p>
        <p className="text-xs">{t('noProblemsDesc')}</p>
      </div>
    );
  }
  return (
    <div className="h-full space-y-0.5 overflow-y-auto p-3">
      <p className="mb-2 text-xs text-stone-400">共 {diagnostics.length} 个问题，点任意一条跳到出错位置</p>
      {diagnostics.map((d, i) => (
        <button
          key={i}
          onClick={() => onJump(d.fileId, d.from)}
          className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#efeee8] dark:hover:bg-white/5"
        >
          {d.severity === 'error'
            ? <AlertCircle size={15} className="mt-0.5 shrink-0 text-[#cf2d56]" />
            : <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#c08532]" />}
          <span className="min-w-0">
            <span className="block text-[13px] leading-snug">{d.message}</span>
            <span className="mt-0.5 block text-[11px] text-stone-400">{basename(d.fileName)} · 第 {d.line} 行</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function HistoryPanel({
  snapshots,
  onSave,
  onRestore,
  onDelete,
}: {
  snapshots: Snapshot[];
  onSave: () => void;
  onRestore: (snap: Snapshot) => void;
  onDelete: (id: string) => void;
}) {
  const t = useT();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <div className="flex h-full flex-col p-3">
      <button
        onClick={onSave}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--volc-blue)] py-2.5 text-sm font-medium text-white transition hover:bg-[#d04200] active:scale-[0.98]"
      >
        <Camera size={15} />{t('saveSnapshot')}
      </button>
      <p className="mt-2 text-xs leading-relaxed text-stone-400">
        快照存在浏览器本地（最多 20 份）。导入新项目替换前会自动存一份，改坏了能回来。
      </p>
      <div className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {snapshots.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-10 text-stone-400">
            <History size={28} className="opacity-40" />
            <p className="text-sm">还没有快照</p>
          </div>
        )}
        {snapshots.map((snap) => (
          <div key={snap.id} className="rounded-xl border border-[var(--volc-border-light)] bg-white p-3 dark:border-[var(--volc-border-dark)] dark:bg-white/5">
            <p className="truncate text-sm font-medium">{snap.label}</p>
            <p className="mt-0.5 text-[11px] text-stone-400">
              {new Date(snap.time).toLocaleString('zh-CN', { hour12: false })} · {snap.files.length} 个文件
            </p>
            {confirmId === snap.id ? (
              <div className="mt-2 flex gap-2 text-xs">
                <button onClick={() => { onRestore(snap); setConfirmId(null); }} className="flex-1 rounded-md bg-[#cf2d56] py-1.5 font-medium text-white">
                  确认恢复（覆盖当前）
                </button>
                <button onClick={() => setConfirmId(null)} className="rounded-md bg-stone-100 px-3 py-1.5 dark:bg-white/10">取消</button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2 text-xs">
                <button
                  onClick={() => setConfirmId(snap.id)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-md bg-[#efeee8] py-1.5 font-medium transition hover:bg-[#e6e5e0] dark:bg-white/10 dark:hover:bg-white/15"
                >
                  <RotateCcw size={12} />恢复
                </button>
                <button
                  onClick={() => onDelete(snap.id)}
                  className="flex items-center justify-center rounded-md px-2.5 py-1.5 text-stone-400 transition hover:bg-red-50 hover:text-[#cf2d56] dark:hover:bg-red-500/10"
                  aria-label="删除快照"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Outline of the active file: headings / functions / classes, click to jump. */
export function OutlinePanel({ file, onJump }: { file: EditorFile | null; onJump: (fileId: string, pos: number) => void }) {
  const items = useMemo(() => {
    if (!file) return [];
    const out: { label: string; kind: string; line: number; pos: number; depth: number }[] = [];
    const lines = file.content.split('\n');
    let offset = 0;
    lines.forEach((text, i) => {
      const pos = offset;
      offset += text.length + 1;
      let m: RegExpMatchArray | null;
      if (file.language === 'markdown' && (m = text.match(/^(#{1,6})\s+(.+)/))) {
        out.push({ label: m[2], kind: '标题', line: i + 1, pos, depth: m[1].length - 1 });
      } else if (file.language === 'html' && (m = text.match(/<h([1-6])[^>]*>([^<]+)</i))) {
        out.push({ label: m[2].trim(), kind: `H${m[1]}`, line: i + 1, pos, depth: Number(m[1]) - 1 });
      } else if ((m = text.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/))) {
        out.push({ label: `${m[1]}()`, kind: '函数', line: i + 1, pos, depth: 0 });
      } else if ((m = text.match(/^\s*(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/))) {
        out.push({ label: m[1], kind: '类', line: i + 1, pos, depth: 0 });
      } else if ((m = text.match(/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/))) {
        out.push({ label: `${m[1]}()`, kind: '函数', line: i + 1, pos, depth: 0 });
      } else if (file.language === 'css' && (m = text.match(/^([.#][\w-]+(?:[^{]*))\{/))) {
        out.push({ label: m[1].trim(), kind: '选择器', line: i + 1, pos, depth: 0 });
      }
    });
    return out;
  }, [file]);

  if (!file) return <p className="p-4 text-sm text-stone-400">没有打开的文件</p>;
  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-stone-400">
        <span className="text-3xl">☰</span>
        <p className="text-sm">{basename(file.name)} 没有可识别的大纲</p>
        <p className="text-xs">标题、函数、类、CSS 选择器会出现在这里</p>
      </div>
    );
  }
  return (
    <div className="h-full space-y-0.5 overflow-y-auto p-3">
      <p className="mb-2 text-xs text-stone-400">{basename(file.name)} · {items.length} 项</p>
      {items.map((item, i) => (
        <button
          key={i}
          onClick={() => onJump(file.id, item.pos)}
          className="flex w-full items-center gap-2 rounded-lg py-1.5 pr-2.5 text-left text-sm transition-colors hover:bg-[#efeee8] dark:hover:bg-white/5"
          style={{ paddingLeft: 10 + item.depth * 14 }}
        >
          <span className="shrink-0 rounded bg-[#e6e5e0] px-1.5 py-0.5 text-[10px] font-medium text-stone-500 dark:bg-white/10 dark:text-stone-300">{item.kind}</span>
          <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{item.label}</span>
          <span className="shrink-0 text-[11px] text-stone-400">{item.line}</span>
        </button>
      ))}
    </div>
  );
}
