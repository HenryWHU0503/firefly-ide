import { useState, useCallback, useEffect } from 'react';
import { EditorView } from '@codemirror/view';
import { Menu, Play, Settings, FileCode, Search, X, RefreshCw } from 'lucide-react';
import CodeEditor from '@/components/CodeEditor';
import TabBar from '@/components/TabBar';
import FileSidebar from '@/components/FileSidebar';
import Toolbar from '@/components/Toolbar';
import SettingsModal from '@/components/SettingsModal';
import FindReplace from '@/components/FindReplace';
import ThemeToggle from '@/components/ThemeToggle';
import { useFileStore } from '@/hooks/useFileStore';
import { useThemeStore } from '@/hooks/useThemeStore';

export default function EditorPage() {
  const {
    files,
    activeFileId,
    sidebarOpen,
    createFile,
    updateFile,
    renameFile,
    deleteFile,
    setActiveFile,
    toggleSidebar,
    setSidebarOpen,
  } = useFileStore();
  const { isDark, fontSize } = useThemeStore();

  const [editorView, setEditorView] = useState<EditorView | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const activeFile = files.find((f) => f.id === activeFileId) || files[0];

  const handleChange = useCallback(
    (value: string) => {
      if (activeFile) {
        updateFile(activeFile.id, value);
      }
    },
    [activeFile, updateFile]
  );

  const handleNewFile = () => {
    createFile();
  };

  const handlePreview = () => {
    if (activeFile?.language === 'html') {
      setPreviewOpen(true);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--volc-bg-light)] text-[var(--volc-text-light)] transition-colors dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)]">
      <header className="relative z-[45] flex h-14 shrink-0 items-center justify-between border-b border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-3 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSidebar}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
            aria-label="文件列表"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--volc-blue)] to-[var(--volc-cyan)] text-white">
              <FileCode size={16} />
            </div>
            <span className="hidden text-sm font-semibold sm:inline">Mobile IDE</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            onClick={handlePreview}
            disabled={activeFile?.language !== 'html'}
            className={[
              'flex h-9 w-9 items-center justify-center rounded-lg transition-all active:scale-95',
              activeFile?.language === 'html'
                ? 'bg-[var(--volc-blue)]/10 text-[var(--volc-blue)] hover:bg-[var(--volc-blue)]/20 dark:bg-[var(--volc-cyan)]/10 dark:text-[var(--volc-cyan)] dark:hover:bg-[var(--volc-cyan)]/20'
                : 'cursor-not-allowed text-gray-300 dark:text-gray-600',
            ].join(' ')}
            aria-label="运行预览"
          >
            <Play size={18} fill={activeFile?.language === 'html' ? 'currentColor' : 'none'} />
          </button>
          <button
            onClick={() => setFindReplaceOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
            aria-label="查找替换"
          >
            <Search size={18} />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
            aria-label="设置"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      <TabBar
        files={files}
        activeFileId={activeFileId}
        onSelect={setActiveFile}
        onClose={deleteFile}
        onNew={handleNewFile}
      />

      <main className="flex min-h-0 flex-1 flex-col p-2">
        {activeFile ? (
          previewOpen ? (
            <div className="flex min-h-0 flex-1 flex-col gap-2">
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[var(--volc-border-light)] bg-white dark:border-[var(--volc-border-dark)]">
                <div className="flex h-10 shrink-0 items-center justify-between border-b border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-3 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
                  <span className="text-sm font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
                    预览
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => window.location.reload()}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                      aria-label="刷新预览"
                    >
                      <RefreshCw size={15} />
                    </button>
                    <button
                      onClick={() => setPreviewOpen(false)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                      aria-label="关闭预览"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
                <iframe
                  title="preview"
                  srcDoc={activeFile.content}
                  className="min-h-0 flex-1 w-full border-0"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
              <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-[var(--volc-border-light)] dark:border-[var(--volc-border-dark)]">
                <CodeEditor
                  key={activeFile.id}
                  value={activeFile.content}
                  language={activeFile.language}
                  onChange={handleChange}
                  fontSize={fontSize}
                  onViewReady={setEditorView}
                />
              </div>
            </div>
          ) : (
            <CodeEditor
              key={activeFile.id}
              value={activeFile.content}
              language={activeFile.language}
              onChange={handleChange}
              fontSize={fontSize}
              onViewReady={setEditorView}
            />
          )
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--volc-border-light)] text-gray-400 dark:border-[var(--volc-border-dark)]">
            <FileCode size={48} className="opacity-40" />
            <p className="text-sm">没有打开的文件</p>
            <button
              onClick={handleNewFile}
              className="rounded-lg bg-[var(--volc-blue)] px-4 py-2 text-sm font-medium text-white transition-all hover:brightness-110 active:scale-95 dark:bg-[var(--volc-cyan)] dark:text-black"
            >
              新建文件
            </button>
          </div>
        )}
      </main>

      <Toolbar view={editorView} />

      <FileSidebar
        files={files}
        activeFileId={activeFileId}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={setActiveFile}
        onDelete={deleteFile}
        onRename={renameFile}
        onNew={handleNewFile}
      />

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <FindReplace view={editorView} isOpen={findReplaceOpen} onClose={() => setFindReplaceOpen(false)} />
    </div>
  );
}
