import { Plus, X, FileCode } from 'lucide-react';
import { EditorFile } from '@/utils/fileHelpers';

interface TabBarProps {
  files: EditorFile[];
  activeFileId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
}

export default function TabBar({ files, activeFileId, onSelect, onClose, onNew }: TabBarProps) {
  return (
    <div className="flex h-12 items-center gap-1 overflow-x-auto border-b border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-2 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
      {files.map((file) => {
        const isActive = file.id === activeFileId;
        return (
          <button
            key={file.id}
            onClick={() => onSelect(file.id)}
            className={[
              'group relative flex min-w-[100px] max-w-[160px] shrink-0 items-center gap-2 rounded-t-lg px-3 py-2 text-sm transition-all',
              'active:scale-[0.98]',
              isActive
                ? 'bg-[var(--volc-bg-light)] text-[var(--volc-blue)] dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-cyan)]'
                : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5',
            ].join(' ')}
          >
            <FileCode size={14} />
            <span className="flex-1 truncate text-left">
              {file.name}
              {file.isDirty && <span className="ml-1 text-[10px]">●</span>}
            </span>
            {isActive && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onClose(file.id);
                }}
                className="rounded p-0.5 opacity-60 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
              >
                <X size={12} />
              </span>
            )}
            {isActive && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[var(--volc-blue)] dark:bg-[var(--volc-cyan)]" />
            )}
          </button>
        );
      })}
      <button
        onClick={onNew}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
        aria-label="新建文件"
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
