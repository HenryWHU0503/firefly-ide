import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorView } from '@codemirror/view';
import { Menu, Play, Settings, FileCode, Search, Github, Check, Command, AlertCircle, ChevronRight, Sparkles, UploadCloud } from 'lucide-react';
import CodeEditor from '@/components/CodeEditor';
import TabBar from '@/components/TabBar';
import FileSidebar, { SidePanel, NewKind } from '@/components/FileSidebar';
import Toolbar from '@/components/Toolbar';
const SettingsModal = lazy(() => import('@/components/SettingsModal'));
import FindReplace from '@/components/FindReplace';
import ThemeToggle from '@/components/ThemeToggle';
import PreviewPanel from '@/components/PreviewPanel';
const NewFileDialog = lazy(() => import('@/components/Dialogs').then((m) => ({ default: m.NewFileDialog })));
const GitHubImportDialog = lazy(() => import('@/components/Dialogs').then((m) => ({ default: m.GitHubImportDialog })));
const ShortcutsDialog = lazy(() => import('@/components/Dialogs').then((m) => ({ default: m.ShortcutsDialog })));
const CommandPalette = lazy(() => import('@/components/CommandPalette'));
import type { Command as PaletteCommand } from '@/components/CommandPalette';
import { useFileStore } from '@/hooks/useFileStore';
import { useThemeStore } from '@/hooks/useThemeStore';
import { useT } from '@/utils/i18n';
import { MotionConfig } from 'motion/react';
import { buildPreviewDocument, findEntryFile } from '@/utils/preview';
import { encodeShareLink } from '@/utils/share';
import { importGitHubRepo, parseGitHubUrl } from '@/utils/github';
import { EditorFile, getLanguageFromFilename, isProbablyTextFile, imageMime, isImageFile } from '@/utils/fileHelpers';
import { computeAllDiagnostics } from '@/utils/diagnostics';
import { Snapshot, listSnapshots, saveSnapshot, deleteSnapshot } from '@/utils/history';
import { ProjectTemplate, templateToFiles } from '@/utils/templates';
import { buildJsRunDocument, buildMarkdownDocument } from '@/utils/runner';
import { exportProjectZip } from '@/utils/exportFiles';
import ContextMenu, { MenuState } from '@/components/ContextMenu';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { pushToGitHub } from '@/utils/githubPush';
import { aiComplete } from '@/utils/aiComplete';
import { BorderTrail, Magnetic, TextLoop, TextShimmer } from '@/components/motion-primitives';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}

/** Track the visual viewport so the toolbar rides above the mobile keyboard. */
function useViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport;
    const apply = () => {
      const h = vv ? vv.height : window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${h}px`);
    };
    apply();
    vv?.addEventListener('resize', apply);
    window.addEventListener('resize', apply);
    return () => {
      vv?.removeEventListener('resize', apply);
      window.removeEventListener('resize', apply);
    };
  }, []);
}

export default function EditorPage() {
  const {
    files, folders, openFileIds, activeFileId, projectName, savedAt,
    createFile, updateFile, renameFile, deleteFile, openFile, closeFile, importFiles,
    createFolder, renameFolder, deleteFolder, duplicateFile, createFileWithContent, reorderOpenFiles, closeOtherTabs,
    undoDelete, moveFile, moveFolder, replaceInFiles, projects, activeProjectId, switchProject, createProject, deleteProject, renameProject,
  } = useFileStore();
  const { isDark, autoPreview, githubToken, githubRepo, aiEndpoint, aiKey, aiModel, animations } = useThemeStore();
  const tr = useT();
  const isDesktop = useIsDesktop();
  useViewportHeight();

  const [editorView, setEditorView] = useState<EditorView | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [editorMenu, setEditorMenu] = useState<MenuState | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newTarget, setNewTarget] = useState<{ dir: string; kind: NewKind }>({ dir: '', kind: 'file' });
  const openNew = useCallback((dir = '', kind: NewKind = 'file') => {
    setNewTarget({ dir, kind });
    setNewFileOpen(true);
  }, []);
  const [githubOpen, setGithubOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [panel, setPanel] = useState<SidePanel>('files');
  const [snapshots, setSnapshots] = useState<Snapshot[]>(() => listSnapshots());
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [toast, setToast] = useState<{ msg: string; action?: { label: string; run: () => void } } | null>(null);
  const [previewReload, setPreviewReload] = useState(0);
  const [previewDoc, setPreviewDoc] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string, action?: { label: string; run: () => void }) => {
    setToast({ msg, action });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 3200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const activeFile = files.find((f) => f.id === activeFileId) ?? null;
  const openFiles = openFileIds
    .map((id) => files.find((f) => f.id === id))
    .filter((f): f is EditorFile => !!f);
  const entryFile = useMemo(() => findEntryFile(files, activeFileId), [files, activeFileId]);
  const diagnostics = useMemo(() => computeAllDiagnostics(files), [files]);

  const jumpTo = useCallback((fileId: string, pos: number) => {
    openFile(fileId);
    setTimeout(() => {
      const view = editorView;
      if (!view) return;
      const anchor = Math.min(pos, view.state.doc.length);
      view.dispatch({ selection: { anchor, head: anchor }, scrollIntoView: true });
      view.focus();
    }, 80);
  }, [openFile, editorView]);

  const handleSaveSnapshot = useCallback((label?: string) => {
    setSnapshots(saveSnapshot(label ?? `手动快照 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`, projectName, files));
    showToast('快照已保存');
  }, [files, projectName, showToast]);

  const handlePasteFile = useCallback(async (dir: string) => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { showToast('剪贴板是空的'); return; }
      const base = dir ? `${dir}/pasted.txt` : 'pasted.txt';
      let name = base;
      let n = 2;
      while (createFileWithContent(name, text)) {
        name = dir ? `${dir}/pasted-${n}.txt` : `pasted-${n}.txt`;
        n++;
        if (n > 50) { showToast('粘贴失败'); return; }
      }
      showToast(`已粘贴为 ${name}`);
    } catch {
      showToast('读不到剪贴板，请允许浏览器剪贴板权限');
    }
  }, [createFileWithContent, showToast]);

  const handleRestoreSnapshot = useCallback((snap: Snapshot) => {
    setSnapshots(saveSnapshot('恢复前自动备份', projectName, files));
    importFiles(snap.files.map((f) => ({ name: f.name, content: f.content, language: f.language, createdAt: f.createdAt, updatedAt: f.updatedAt })), 'replace', snap.projectName);
    showToast(`已恢复快照「${snap.label}」`);
  }, [files, projectName, importFiles, showToast]);

  const runTarget = useMemo(() => {
    // With an HTML entry around, running a JS file means running the whole
    // page (its DOM exists); standalone JS run is for pure-JS projects.
    if (!entryFile && activeFile && (activeFile.language === 'javascript' || activeFile.language === 'typescript')) {
      return { kind: 'js' as const, file: activeFile };
    }
    if (activeFile?.language === 'markdown') return { kind: 'md' as const, file: activeFile };
    if (entryFile) return { kind: 'html' as const, file: entryFile };
    return null;
  }, [activeFile, entryFile]);

  const buildDoc = useCallback(async () => {
    if (!runTarget) return '';
    if (runTarget.kind === 'js') return buildJsRunDocument(runTarget.file.content, runTarget.file.name);
    if (runTarget.kind === 'md') return buildMarkdownDocument(runTarget.file.content, runTarget.file.name);
    return buildPreviewDocument(files, runTarget.file, { consoleCapture: true });
  }, [files, runTarget]);

  // Rebuild preview document (debounced when auto-refresh is on)
  useEffect(() => {
    if (!previewOpen || !runTarget) return;
    if (!autoPreview && previewDoc) return;
    const t = setTimeout(() => { void buildDoc().then(setPreviewDoc); }, autoPreview ? 800 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewOpen, files, runTarget?.file.id, runTarget?.kind, autoPreview]);

  const refreshPreview = useCallback(() => {
    void buildDoc().then(setPreviewDoc);
    setPreviewReload((n) => n + 1);
  }, [buildDoc]);

  const handleChange = useCallback((id: string, value: string) => updateFile(id, value), [updateFile]);

  const handleDelete = useCallback((id: string) => {
    const name = files.find((f) => f.id === id)?.name ?? '文件';
    deleteFile(id);
    showToast(`已删除 ${name}`, {
      label: tr('undo'),
      run: () => { if (undoDelete()) showToast('已恢复'); },
    });
  }, [deleteFile, showToast, files, undoDelete]);

  const handleDeleteFolder = useCallback((path: string) => {
    deleteFolder(path);
    showToast(`已删除文件夹 ${path}/`, {
      label: tr('undo'),
      run: () => { if (undoDelete()) showToast('已恢复'); },
    });
  }, [deleteFolder, showToast, undoDelete]);

  const handlePush = useCallback(async () => {
    if (!githubToken || !githubRepo) {
      showToast('先在设置里填 GitHub 仓库和 token');
      setSettingsOpen(true);
      return;
    }
    if (!window.confirm(`把当前项目 ${files.length} 个文件推送到 ${githubRepo}？`)) return;
    setBusy('推送中…');
    try {
      const url = await pushToGitHub(githubRepo, githubToken, files,
        `萤火 Firefly 同步 ${new Date().toLocaleString('zh-CN', { hour12: false })}`,
        (msg) => setBusy(msg));
      showToast('推送成功', { label: '看提交', run: () => window.open(url, '_blank') });
    } catch (err) {
      showToast(err instanceof Error ? err.message : '推送失败');
    } finally {
      setBusy(null);
    }
  }, [githubToken, githubRepo, files, showToast]);

  const handleAiComplete = useCallback(async () => {
    if (!editorView || !activeFile) return;
    if (!aiKey) {
      showToast('先在设置里填 AI 接口的 key');
      setSettingsOpen(true);
      return;
    }
    const doc = editorView.state.doc.toString();
    const pos = editorView.state.selection.main.head;
    setBusy('AI 续写中…');
    try {
      const text = await aiComplete(aiEndpoint, aiKey, aiModel, activeFile.name, doc.slice(0, pos), doc.slice(pos));
      if (!text) { showToast('AI 没返回内容'); return; }
      editorView.dispatch({
        changes: { from: pos, insert: text },
        selection: { anchor: pos + text.length },
      });
      editorView.focus();
      showToast('已插入 AI 补全（Ctrl+Z 可撤销）');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI 补全失败');
    } finally {
      setBusy(null);
    }
  }, [editorView, activeFile, aiKey, aiEndpoint, aiModel, showToast]);

  const handleFormat = useCallback(async () => {
    if (!editorView || !activeFile) return;
    const code = editorView.state.doc.toString();
    try {
      const beautify = await import('js-beautify');
      const opts = { indent_size: useThemeStore.getState().tabSize, end_with_newline: true };
      let formatted: string | null = null;
      if (activeFile.language === 'html') formatted = beautify.html(code, opts);
      else if (activeFile.language === 'css') formatted = beautify.css(code, opts);
      else if (['javascript', 'typescript', 'json'].includes(activeFile.language)) {
        formatted = activeFile.language === 'json'
          ? JSON.stringify(JSON.parse(code), null, opts.indent_size) + '\n'
          : beautify.js(code, opts);
      }
      if (formatted === null) { showToast('这种文件暂不支持格式化'); return; }
      if (formatted === code) { showToast('已经很整齐了'); return; }
      const head = editorView.state.selection.main.head;
      editorView.dispatch({
        changes: { from: 0, to: code.length, insert: formatted },
        selection: { anchor: Math.min(head, formatted.length) },
      });
      editorView.focus();
      showToast('已格式化');
    } catch {
      showToast('格式化失败，先检查语法错误');
    }
  }, [editorView, activeFile, showToast]);

  const handleImportDevice = useCallback(async (fileList: FileList) => {
    const incoming: Omit<EditorFile, 'id'>[] = [];
    const now = Date.now();
    for (const file of Array.from(fileList)) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const { default: JSZip } = await import('jszip');
        const zip = await JSZip.loadAsync(file);
        for (const entry of Object.values(zip.files)) {
          if (entry.dir) continue;
          const mime = imageMime(entry.name);
          if (!isProbablyTextFile(entry.name) && !mime) continue;
          const content = mime
            ? `data:${mime};base64,${await entry.async('base64')}`
            : await entry.async('string');
          if (content.length > 1024 * 1024) continue;
          incoming.push({
            name: entry.name, content,
            language: getLanguageFromFilename(entry.name),
            createdAt: now, updatedAt: now,
          });
        }
      } else if ((isProbablyTextFile(file.name) || imageMime(file.name)) && file.size <= 512 * 1024) {
        const mime = imageMime(file.name);
        const content = mime
          ? await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.readAsDataURL(file);
            })
          : await file.text();
        incoming.push({
          name: file.name, content,
          language: getLanguageFromFilename(file.name),
          createdAt: now, updatedAt: now,
        });
      }
    }
    if (!incoming.length) { showToast('没有可导入的文件（文本或图片，单个 ≤512KB）'); return; }
    const count = importFiles(incoming, 'merge');
    showToast(`已导入 ${count} 个文件`);
    setSidebarOpen(false);
  }, [importFiles, showToast]);

  const handleImportGitHub = useCallback(
    async (url: string, mode: 'merge' | 'replace', onProgress: (msg: string) => void) => {
      const target = parseGitHubUrl(url);
      if (!target) throw new Error('链接格式不对，粘贴 github.com/owner/repo 这样的地址');
      const result = await importGitHubRepo(target, onProgress);
      if (mode === 'replace') {
        setSnapshots(saveSnapshot('GitHub 导入前自动备份', projectName, files));
      }
      const count = importFiles(result.files, mode, result.projectName);
      setSidebarOpen(false);
      return `已导入 ${result.projectName}（${result.branch}）的 ${count} 个文件${result.skipped ? `，跳过 ${result.skipped} 个` : ''}`;
    },
    [importFiles, files, projectName],
  );

  const handleApplyTemplate = useCallback((template: ProjectTemplate) => {
    setSnapshots(saveSnapshot('套用模板前自动备份', projectName, files));
    importFiles(templateToFiles(template), 'replace', template.name);
    setNewFileOpen(false);
    showToast(`已创建模板项目「${template.name}」，旧项目在历史快照里`);
  }, [files, projectName, importFiles, showToast]);

  const handleShare = useCallback(async () => {
    if (!entryFile) throw new Error('no entry');
    return encodeShareLink(files, entryFile);
  }, [files, entryFile]);

  // Desktop shortcuts (JetBrains-flavoured)
  const lastShiftRef = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Double Shift = Search Everywhere (command palette), like JetBrains
      if (e.key === 'Shift' && !e.repeat) {
        const now = Date.now();
        if (now - lastShiftRef.current < 400) {
          lastShiftRef.current = 0;
          setPaletteOpen(true);
        } else {
          lastShiftRef.current = now;
        }
        return;
      }
      if (e.altKey && e.key === 'Insert') {
        e.preventDefault();
        openNew();
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if ((key === 'p' || key === 'a') && e.shiftKey) {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (key === 'f' && e.shiftKey) {
        e.preventDefault();
        setPanel('search');
        if (!isDesktop) setSidebarOpen(true);
      } else if (key === 'e') {
        e.preventDefault();
        setQuickOpen(true);
      } else if (key === 'r') {
        e.preventDefault();
        setFindReplaceOpen(true);
      } else if (key === 'b') {
        e.preventDefault();
        if (!isDesktop) setSidebarOpen((v) => !v);
      } else if (key === 's') {
        e.preventDefault();
        showToast(tr('autoSaved'));
      } else if (key === 'p') {
        e.preventDefault();
        setQuickOpen(true);
      } else if (key === 'f') {
        e.preventDefault();
        setFindReplaceOpen(true);
      } else if (key === 'enter') {
        e.preventDefault();
        if (runTarget) setPreviewOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [runTarget, showToast, isDesktop, openNew]);

  useEffect(() => {
    if (!previewExpanded) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setPreviewExpanded(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [previewExpanded]);

  const openPanel = useCallback((next: SidePanel) => {
    setPanel(next);
    if (!isDesktop) setSidebarOpen(true);
  }, [isDesktop]);

  const commands: PaletteCommand[] = [
    { id: 'run', title: runTarget?.kind === 'js' ? tr('cmdRunJs') : runTarget?.kind === 'md' ? tr('cmdPreviewMd') : tr('cmdRunPreview'), hint: 'Ctrl+Enter', run: () => runTarget && setPreviewOpen(true) },
    { id: 'new', title: tr('cmdNew'), run: () => openNew() },
    { id: 'new-folder', title: tr('newFolder'), run: () => openNew('', 'folder') },
    { id: 'github', title: tr('githubImport'), run: () => setGithubOpen(true) },
    { id: 'search', title: tr('cmdSearchAll'), run: () => openPanel('search') },
    { id: 'problems', title: `${tr('cmdProblems')} (${diagnostics.length})`, run: () => openPanel('problems') },
    { id: 'history', title: tr('cmdHistory'), run: () => openPanel('history') },
    { id: 'snapshot', title: tr('saveSnapshot'), run: () => handleSaveSnapshot() },
    { id: 'find', title: tr('findReplace'), hint: 'Ctrl+F', run: () => setFindReplaceOpen(true) },
    { id: 'quick', title: tr('cmdQuickOpen'), hint: 'Ctrl+P', run: () => setQuickOpen(true) },
    { id: 'format', title: tr('cmdFormat'), run: () => void handleFormat() },
    { id: 'theme', title: tr('themeToggle'), run: () => useThemeStore.getState().toggleTheme() },
    { id: 'ai', title: tr('aiBtn'), run: () => void handleAiComplete() },
    { id: 'push', title: tr('pushBtn'), run: () => void handlePush() },
    { id: 'settings', title: tr('settings'), run: () => setSettingsOpen(true) },
    { id: 'export', title: tr('exportZip'), run: () => void exportProjectZip(files, projectName) },
    { id: 'share', title: tr('shareLink'), run: () => { if (entryFile) void handleShare().then((link) => navigator.clipboard.writeText(link)).then(() => showToast('分享链接已复制')); } },
    { id: 'shortcuts', title: tr('shortcuts'), run: () => setShortcutsOpen(true) },
    ...files.map((f) => ({ id: `open-${f.id}`, title: `${tr('open')} ${f.name}`, run: () => openFile(f.id) })),
  ];

  const headerBtn =
    'flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]';

  return (
    <MotionConfig reducedMotion={animations ? 'never' : 'always'}>
    <div
      className={`${animations ? '' : 'no-anim '}relative flex flex-col bg-[var(--volc-bg-light)] text-[var(--volc-text-light)] transition-colors dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)]`}
      style={{ height: 'var(--app-height, 100dvh)' }}
      onContextMenu={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest('input, textarea, [contenteditable="true"]')) return;
        e.preventDefault();
      }}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files.length) void handleImportDevice(e.dataTransfer.files);
      }}
    >
      {dragOver && (
        <div className="pointer-events-none absolute inset-3 z-[90] flex items-center justify-center rounded-3xl border-2 border-dashed border-[var(--volc-blue)] bg-[#f7f7f4]/90 text-base font-medium text-[#26251e] dark:bg-[#1a1915]/90 dark:text-[#eceade]">
          松开导入文件到项目
        </div>
      )}
      <header className="glass relative z-[45] flex h-14 shrink-0 items-center justify-between border-b border-[var(--volc-border-light)] px-2 pt-[env(safe-area-inset-top)] dark:border-[var(--volc-border-dark)] sm:px-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {!isDesktop && (
            <button onClick={() => setSidebarOpen(true)} className={headerBtn} aria-label="文件列表">
              <Menu size={20} />
            </button>
          )}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#26251e] dark:bg-[#eceade]" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff7a3c] firefly-dot" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold tracking-tight">萤火 <span className="font-normal text-stone-400">Firefly</span></p>
            <p className="hidden truncate text-[11px] text-stone-400 sm:block">{projectName}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button onClick={() => setPaletteOpen(true)} className={headerBtn} aria-label={tr('commandPalette')} title={`${tr('commandPalette')} (Ctrl+Shift+P)`}>
            <Command size={18} />
          </button>
          <button onClick={() => setGithubOpen(true)} className={headerBtn} aria-label={tr('githubImport')} title={tr('githubImport')}>
            <Github size={18} />
          </button>
          <ThemeToggle />
          <Magnetic intensity={0.28} range={72} enabled={animations}>
          <button
            onClick={() => runTarget && setPreviewOpen((v) => !v)}
            disabled={!runTarget}
            className={[
              'shine flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-all active:scale-95 sm:px-3.5',
              runTarget
                ? previewOpen
                  ? 'bg-[#26251e] text-[#f7f7f4] dark:bg-[#eceade] dark:text-[#26251e]'
                  : 'bg-[var(--volc-blue)] text-white hover:bg-[#d04200]'
                : 'cursor-not-allowed text-stone-300 dark:text-stone-600',
            ].join(' ')}
            aria-label="运行预览"
            title={runTarget ? `运行 ${runTarget.file.name}（Ctrl+Enter）` : '需要 HTML / JS / Markdown 文件才能运行'}
          >
            <Play size={16} fill="currentColor" />
            <span className="hidden sm:inline">{tr('run')}</span>
          </button>
          </Magnetic>
          <button onClick={() => setFindReplaceOpen(true)} className={headerBtn} aria-label={tr('findReplace')} title={`${tr('findReplace')} (Ctrl+F)`}>
            <Search size={18} />
          </button>
          <button onClick={() => void handleAiComplete()} className={headerBtn} aria-label={tr('aiComplete')} title={tr('aiBtn')}>
            <Sparkles size={18} className={busy?.startsWith('AI') ? 'animate-pulse text-[var(--volc-blue)]' : ''} />
          </button>
          <button onClick={() => void handlePush()} className={headerBtn} aria-label={tr('pushBtn')} title={tr('pushBtn')}>
            <UploadCloud size={18} className={busy && !busy.startsWith('AI') ? 'animate-pulse text-[var(--volc-blue)]' : ''} />
          </button>
          <button onClick={() => setSettingsOpen(true)} className={headerBtn} aria-label={tr('settingsBtn')}>
            <Settings size={18} />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <FileSidebar
          files={files}
          folders={folders}
          activeFileId={activeFileId}
          projectName={projectName}
          isOpen={sidebarOpen}
          isDesktop={isDesktop}
          onClose={() => setSidebarOpen(false)}
          onSelect={openFile}
          onDelete={handleDelete}
          onRename={renameFile}
          onNew={openNew}
          onImportDevice={(fl) => void handleImportDevice(fl)}
          onImportGitHub={() => setGithubOpen(true)}
          panel={panel}
          onPanelChange={setPanel}
          diagnostics={diagnostics}
          snapshots={snapshots}
          onJump={jumpTo}
          onSaveSnapshot={() => handleSaveSnapshot()}
          onRestoreSnapshot={handleRestoreSnapshot}
          onDeleteSnapshot={(id) => setSnapshots(deleteSnapshot(id))}
          onRenameFolder={renameFolder}
          onDeleteFolder={handleDeleteFolder}
          onDuplicate={duplicateFile}
          onPasteFile={(dir) => void handlePasteFile(dir)}
          onToast={showToast}
          onMoveFile={moveFile}
          onMoveFolder={moveFolder}
          onReplaceAll={(q, r) => {
            const n = replaceInFiles(q, r);
            showToast(n ? `已替换 ${n} 处` : '没有找到可替换的内容');
            return n;
          }}
          projects={projects}
          activeProjectId={activeProjectId}
          onSwitchProject={switchProject}
          onCreateProject={createProject}
          onDeleteProject={deleteProject}
          onRenameProject={renameProject}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TabBar
            files={openFiles}
            activeFileId={activeFileId}
            onSelect={openFile}
            onClose={closeFile}
            onNew={() => openNew()}
            onReorder={reorderOpenFiles}
            onCloseOthers={closeOtherTabs}
            onDuplicate={duplicateFile}
            onToast={showToast}
          />

          <main className={`relative flex min-h-0 flex-1 ${isDesktop && previewOpen && !previewExpanded ? 'flex-row' : 'flex-col'}`}>
            <section className="flex min-h-0 min-w-0 flex-1 flex-col">
              {activeFile && (
                <div className="flex h-8 shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 font-mono text-[11px] text-stone-400 [scrollbar-width:none] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] [&::-webkit-scrollbar]:hidden">
                  <span className="shrink-0">{projectName}</span>
                  {activeFile.name.split('/').map((part, i, arr) => (
                    <span key={i} className="flex shrink-0 items-center gap-1">
                      <ChevronRight size={11} />
                      <span className={i === arr.length - 1 ? 'font-medium text-stone-600 dark:text-stone-200' : ''}>{part}</span>
                    </span>
                  ))}
                  <span className="ml-auto shrink-0 pl-3">
                    {activeFile.content.split('\n').length} {tr('linesUnit')} · {new Blob([activeFile.content]).size} B
                  </span>
                </div>
              )}
              {activeFile ? (
                <div
                  className="min-h-0 flex-1"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const view = editorView;
                    const sel = view?.state.selection.main;
                    const selected = view && sel && !sel.empty
                      ? view.state.doc.sliceString(sel.from, sel.to) : '';
                    setEditorMenu({
                      x: e.clientX, y: e.clientY,
                      items: [
                        { label: tr('cut'), hint: 'Ctrl+X', run: () => { if (selected) { void navigator.clipboard.writeText(selected); view?.dispatch({ changes: { from: sel!.from, to: sel!.to, insert: '' } }); } } },
                        { label: tr('copy'), hint: 'Ctrl+C', run: () => { if (selected) void navigator.clipboard.writeText(selected); } },
                        { label: tr('paste'), hint: 'Ctrl+V', run: () => { void navigator.clipboard.readText().then((text) => { if (view && text) view.dispatch(view.state.replaceSelection(text)); }).catch(() => showToast('读不到剪贴板，请用 Ctrl+V')); } },
                        { label: tr('selectAll'), hint: 'Ctrl+A', run: () => { view?.dispatch({ selection: { anchor: 0, head: view.state.doc.length } }); view?.focus(); } },
                        { separator: true, label: '', run: () => {} },
                        { label: tr('formatDoc'), run: () => void handleFormat() },
                        { label: tr('findReplace'), hint: 'Ctrl+F', run: () => setFindReplaceOpen(true) },
                        { label: tr('commandPalette'), hint: 'Ctrl+Shift+P', run: () => setPaletteOpen(true) },
                        { separator: true, label: '', run: () => {} },
                        { label: previewOpen ? '关闭预览' : '运行预览', hint: 'Ctrl+Enter', run: () => runTarget && setPreviewOpen((v) => !v) },
                      ],
                    });
                  }}
                >
                {isImageFile(activeFile) ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 overflow-auto bg-[repeating-conic-gradient(#efeee8_0%_25%,#fafaf7_0%_50%)] bg-[length:20px_20px] p-6 dark:bg-[repeating-conic-gradient(#2a2922_0%_25%,#23221d_0%_50%)]">
                    <img src={activeFile.content} alt={activeFile.name} className="max-h-[80%] max-w-full rounded-lg shadow-lg" />
                    <p className="rounded-full bg-[#26251e]/80 px-3 py-1 text-xs text-[#f7f7f4]">
                      {activeFile.name} · {Math.round(activeFile.content.length * 0.75 / 1024)} KB · 预览中引用此路径即可显示
                    </p>
                  </div>
                ) : (
                <CodeEditor
                  file={activeFile}
                  onChange={handleChange}
                  onViewReady={setEditorView}
                  onCursorChange={(line, col) => setCursor({ line, col })}
                  onFormat={() => void handleFormat()}
                  onRenameRequest={() => window.dispatchEvent(new CustomEvent('firefly:rename-active'))}
                />
                )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-stone-400">
                  <FileCode size={48} className="opacity-40" />
                  <p className="text-base font-semibold"><span className="gradient-text">萤火</span> <span className="text-sm font-normal text-stone-400">· 没有打开的文件</span></p>
                  <p className="h-5 text-[13px] text-stone-400">
                    <TextLoop enabled={animations}>
                      <span>{tr('tip1')}</span><span>{tr('tip2')}</span><span>{tr('tip3')}</span><span>{tr('tip4')}</span><span>{tr('tip5')}</span>
                    </TextLoop>
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setNewFileOpen(true)}
                      className="rounded-lg bg-[var(--volc-blue)] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#d04200] active:scale-95"
                    >
                      新建文件
                    </button>
                    <button
                      onClick={() => setGithubOpen(true)}
                      className="flex items-center gap-1.5 rounded-lg border border-[var(--volc-border-light)] px-4 py-2.5 text-sm font-medium active:scale-95 dark:border-[var(--volc-border-dark)]"
                    >
                      <Github size={15} />导入 GitHub 项目
                    </button>
                  </div>
                </div>
              )}
            </section>

            {previewOpen && runTarget && (
              <motion.section
                layout
                transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                className={
                  previewExpanded
                    ? 'absolute inset-0 z-30 flex min-h-0 flex-col bg-white dark:bg-[#1e1d18]'
                    : isDesktop
                      ? 'relative flex min-h-0 w-1/2 shrink-0 flex-col border-l border-[var(--volc-border-light)] dark:border-[var(--volc-border-dark)]'
                      : 'relative flex min-h-0 flex-1 flex-col border-t border-[var(--volc-border-light)] dark:border-[var(--volc-border-dark)]'
                }
              >
                <BorderTrail size={90} enabled={animations} />
                <PreviewPanel
                  documentHtml={previewDoc}
                  entryName={runTarget.file.name}
                  reloadKey={previewReload}
                  onRefresh={refreshPreview}
                  onClose={() => { setPreviewOpen(false); setPreviewExpanded(false); }}
                  onShare={handleShare}
                  expanded={previewExpanded}
                  onToggleExpand={() => setPreviewExpanded((v) => !v)}
                />
              </motion.section>
            )}
          </main>

          <div className="flex h-7 shrink-0 items-center gap-3 border-t border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-3 text-[11px] text-stone-400 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
            {activeFile && (
              <>
                <span className="max-w-[40%] truncate">{activeFile.name}</span>
                <span className="flex items-center gap-0.5">{tr('line')} <NumberFlow value={cursor.line} /> · {tr('col')} <NumberFlow value={cursor.col} /></span>
                <span className="hidden sm:inline">{activeFile.language}</span>
              </>
            )}
            <button
              onClick={() => openPanel('problems')}
              className={`ml-auto flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-black/5 dark:hover:bg-white/10 ${diagnostics.length ? 'text-[#cf2d56]' : ''}`}
              title="查看问题面板"
            >
              <AlertCircle size={12} /><NumberFlow value={diagnostics.length} />
            </button>
            <span className="flex items-center gap-1">
              {busy && <TextShimmer enabled={animations}>{busy}</TextShimmer>}
              {savedAt && <><Check size={12} className="text-green-500" />{tr('saved')} {new Date(savedAt).toLocaleTimeString('zh-CN', { hour12: false })}</>}
            </span>
          </div>

          {!isDesktop && <Toolbar view={editorView} onFormat={() => void handleFormat()} />}
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed bottom-32 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#26251e] py-2 pl-4 pr-2 text-sm text-[#f7f7f4] shadow-lg dark:bg-[#eceade] dark:text-[#26251e] lg:bottom-10"
          >
            <span>{toast.msg}</span>
            {toast.action && (
              <button
                onClick={() => { toast.action!.run(); setToast(null); }}
                className="rounded-full bg-[var(--volc-blue)] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#d04200] active:scale-95"
              >
                {toast.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {editorMenu && <ContextMenu menu={editorMenu} onClose={() => setEditorMenu(null)} />}

      <Suspense fallback={null}>{settingsOpen && <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />}</Suspense>
      <FindReplace view={editorView} isOpen={findReplaceOpen} onClose={() => setFindReplaceOpen(false)} />
      {newFileOpen && (
        <Suspense fallback={null}><NewFileDialog
          onClose={() => setNewFileOpen(false)}
          onCreate={(name) => createFile(name)}
          onCreateFolder={(path) => createFolder(path)}
          onTemplate={handleApplyTemplate}
          initialDir={newTarget.dir}
          initialKind={newTarget.kind}
        /></Suspense>
      )}
      {paletteOpen && <Suspense fallback={null}><CommandPalette commands={commands} onClose={() => setPaletteOpen(false)} /></Suspense>}
      {shortcutsOpen && <Suspense fallback={null}><ShortcutsDialog onClose={() => setShortcutsOpen(false)} /></Suspense>}
      {githubOpen && (
        <Suspense fallback={null}><GitHubImportDialog onClose={() => setGithubOpen(false)} onImport={handleImportGitHub} /></Suspense>
      )}
      {quickOpen && (
        <QuickOpen
          files={files}
          onClose={() => setQuickOpen(false)}
          onPick={(id) => { openFile(id); setQuickOpen(false); }}
        />
      )}
    </div>
    </MotionConfig>
  );
}

function QuickOpen({ files, onClose, onPick }: { files: EditorFile[]; onClose: () => void; onPick: (id: string) => void }) {
  const tr = useT();
  const [query, setQuery] = useState('');
  const matches = files
    .filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 12);
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 p-4 pt-[12dvh] backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] shadow-2xl dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="快速打开文件"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches[0]) onPick(matches[0].id);
            if (e.key === 'Escape') onClose();
          }}
          placeholder={tr('quickOpenPh')}
          className="w-full border-b border-[var(--volc-border-light)] bg-transparent px-4 py-3.5 text-sm outline-none dark:border-[var(--volc-border-dark)]"
          autoFocus
        />
        <div className="max-h-[50dvh] overflow-y-auto p-1.5">
          {matches.map((f) => (
            <button
              key={f.id}
              onClick={() => onPick(f.id)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-stone-100 dark:hover:bg-white/5"
            >
              <FileCode size={15} className="shrink-0 text-stone-400" />
              <span className="truncate">{f.name}</span>
            </button>
          ))}
          {matches.length === 0 && <p className="px-3 py-6 text-center text-sm text-stone-400">{tr('noMatch')}</p>}
        </div>
      </div>
    </div>
  );
}
