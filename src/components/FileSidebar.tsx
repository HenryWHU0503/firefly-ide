import { useState, useMemo } from 'react';
import { X, FileCode, FileJson, FileType2, Trash2, Check, PenLine, Search, Download, Archive } from 'lucide-react';
import { EditorFile, getFileIconClass } from '@/utils/fileHelpers';
import { exportSingleFile, exportProjectZip } from '@/utils/exportFiles';

interface FileSidebarProps {
  files: EditorFile[];
  activeFileId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onNew: () => void;
}

const languageIcons: Record<string, typeof FileCode> = {
  html: FileType2,
  css: FileType2,
  javascript: FileJson,
  typescript: FileJson,
  json: FileJson,
  markdown: FileCode,
  plaintext: FileCode,
};

export default function FileSidebar({
  files,
  activeFileId,
  isOpen,
  onClose,
  onSelect,
  onDelete,
  onRename,
  onNew,
}: FileSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return files;
    return files.filter((file) => file.name.toLowerCase().includes(query));
  }, [files, searchQuery]);

  const startRename = (file: EditorFile) => {
    setEditingId(file.id);
    setEditingName(file.name);
  };

  const confirmRename = () => {
    if (editingId) {
      onRename(editingId, editingName);
      setEditingId(null);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}
      <aside
        className={[
          'fixed left-0 top-14 z-50 h-[calc(100%-3.5rem)] w-72 transform border-r border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] shadow-2xl transition-transform duration-300 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--volc-border-light)] px-4 dark:border-[var(--volc-border-dark)]">
          <h2 className="text-base font-semibold text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
            文件
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>
        <div className="h-[calc(100%-3.5rem)] overflow-y-auto p-3">
          <button
            onClick={onNew}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--volc-blue)] px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:brightness-110 active:scale-[0.98] dark:bg-[var(--volc-cyan)] dark:text-black"
          >
            新建文件
          </button>

          <div className="relative mb-3">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索文件..."
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] py-2 pl-9 pr-3 text-sm text-[var(--volc-text-light)] outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)] dark:focus:border-[var(--volc-cyan)]"
            />
          </div>

          <div className="space-y-1">
            {filteredFiles.map((file) => {
              const Icon = languageIcons[file.language] || FileCode;
              const isEditing = editingId === file.id;
              return (
                <div
                  key={file.id}
                  onClick={() => onSelect(file.id)}
                  className={[
                    'group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors',
                    file.id === activeFileId
                      ? 'bg-[var(--volc-blue)]/10 text-[var(--volc-blue)] dark:bg-[var(--volc-cyan)]/10 dark:text-[var(--volc-cyan)]'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5',
                  ].join(' ')}
                >
                  <Icon size={18} className={getFileIconClass(file.language)} />
                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-1">
                      <input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmRename();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        onFocus={(e) => e.target.select()}
                        className="flex-1 rounded border border-[var(--volc-blue)] bg-transparent px-1 py-0.5 text-sm outline-none dark:border-[var(--volc-cyan)]"
                        autoFocus
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmRename();
                        }}
                        className="rounded p-1 text-[var(--volc-blue)] hover:bg-black/5 dark:text-[var(--volc-cyan)]"
                      >
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="flex-1 truncate text-sm">{file.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(file);
                        }}
                        className="rounded p-1 opacity-0 transition-opacity hover:bg-black/5 group-hover:opacity-100 dark:hover:bg-white/10"
                      >
                        <PenLine size={14} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(file.id);
                        }}
                        className="rounded p-1 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 dark:hover:bg-red-500/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {activeFileId && (
            <div className="mt-4 space-y-2 border-t border-[var(--volc-border-light)] pt-3 dark:border-[var(--volc-border-dark)]">
              <button
                onClick={() => {
                  const file = files.find((f) => f.id === activeFileId);
                  if (file) exportSingleFile(file);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] py-2 text-sm text-[var(--volc-text-light)] transition-colors active:scale-[0.98] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)]"
              >
                <Download size={16} />
                导出当前文件
              </button>
              <button
                onClick={() => exportProjectZip(files)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--volc-blue)] py-2 text-sm font-medium text-white transition-colors active:scale-[0.98] dark:bg-[var(--volc-cyan)] dark:text-black"
              >
                <Archive size={16} />
                导出全部为 ZIP
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
