import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useT } from '@/utils/i18n';

export interface Command {
  id: string;
  title: string;
  hint?: string;
  run: () => void;
}

export default function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.title.toLowerCase().includes(q) || c.hint?.toLowerCase().includes(q),
    );
  }, [commands, query]);

  useEffect(() => setIndex(0), [query]);
  useEffect(() => {
    listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const pick = (cmd: Command) => {
    onClose();
    cmd.run();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 p-4 pt-[10dvh] backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: -14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] shadow-2xl dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="命令面板"
      >
        <div className="flex items-center gap-2 border-b border-[var(--volc-border-light)] px-4 dark:border-[var(--volc-border-dark)]">
          <Search size={16} className="shrink-0 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, matches.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
              if (e.key === 'Enter' && matches[index]) pick(matches[index]);
              if (e.key === 'Escape') onClose();
            }}
            placeholder={t('palettePh')}
            className="w-full bg-transparent py-3.5 text-sm outline-none"
            autoFocus
          />
          <kbd className="hidden shrink-0 rounded border border-[var(--volc-border-light)] px-1.5 py-0.5 font-mono text-[10px] text-stone-400 dark:border-[var(--volc-border-dark)] sm:block">ESC</kbd>
        </div>
        <div ref={listRef} className="max-h-[52dvh] overflow-y-auto p-1.5">
          {matches.map((cmd, i) => (
            <button
              key={cmd.id}
              onClick={() => pick(cmd)}
              onMouseEnter={() => setIndex(i)}
              className={[
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                i === index ? 'bg-[#efeee8] dark:bg-white/10' : '',
              ].join(' ')}
            >
              <span className="flex-1 truncate">{cmd.title}</span>
              {cmd.hint && <span className="shrink-0 font-mono text-[11px] text-stone-400">{cmd.hint}</span>}
            </button>
          ))}
          {matches.length === 0 && <p className="px-3 py-8 text-center text-sm text-stone-400">没有匹配的命令</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}
