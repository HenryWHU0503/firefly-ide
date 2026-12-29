import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X, Trash2, Check, Search, Download, Archive,
  FolderOpen, Github, FilePlus2, FolderPlus, ChevronRight, ChevronDown, Folder, FolderOpen as FolderOpenIcon, Plus, Pencil,
} from 'lucide-react';
import { EditorFile, basename, formatBytes } from '@/utils/fileHelpers';
import { exportSingleFile, exportProjectZip } from '@/utils/exportFiles';
import { FileDiagnostic } from '@/utils/diagnostics';
import { Snapshot } from '@/utils/history';
import { SearchPanel, ProblemsPanel, HistoryPanel, OutlinePanel } from './SidePanels';
import FileIcon from './FileIcon';
import ContextMenu, { MenuState, longPressHandlers } from './ContextMenu';
import { motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import type { ProjectSnapshot } from '@/hooks/useFileStore';
import { useT } from '@/utils/i18n';

export type SidePanel = 'files' | 'search' | 'problems' | 'history' | 'outline';
export type NewKind = 'file' | 'folder';

interface FileSidebarProps {
  files: EditorFile[];
  folders: string[];
  activeFileId: string | null;
  projectName: string;
  isOpen: boolean;
  isDesktop: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => string | null;
  onNew: (dir?: string, kind?: NewKind) => void;
  onImportDevice: (files: FileList) => void;
  onImportGitHub: () => void;
  onRenameFolder: (oldPath: string, newPath: string) => string | null;
  onDeleteFolder: (path: string) => void;
  onDuplicate: (id: string) => void;
  onPasteFile: (dir: string) => void;
  onToast: (msg: string) => void;
  panel: SidePanel;
  onPanelChange: (panel: SidePanel) => void;
  diagnostics: FileDiagnostic[];
  snapshots: Snapshot[];
  onJump: (fileId: string, pos: number) => void;
  onSaveSnapshot: () => void;
  onRestoreSnapshot: (snap: Snapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onMoveFile: (id: string, targetDir: string) => string | null;
  onMoveFolder: (path: string, targetDir: string) => string | null;
  onReplaceAll: (query: string, replacement: string) => number;
  projects: ProjectSnapshot[];
  activeProjectId: string;
  onSwitchProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onRenameProject: (id: string, name: string) => void;
}

interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  file?: EditorFile;
  children: TreeNode[];
}

function buildTree(files: EditorFile[], folders: string[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', isFolder: true, children: [] };
  const folderNodes = new Map<string, TreeNode>([['', root]]);
  const ensureFolder = (path: string): TreeNode => {
    const existing = folderNodes.get(path);
    if (existing) return existing;
    const parentPath = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    const parent = ensureFolder(parentPath);
    const node: TreeNode = { name: basename(path), path, isFolder: true, children: [] };
    parent.children.push(node);
    folderNodes.set(path, node);
    return node;
  };
  [...folders].sort().forEach(ensureFolder);
  for (const file of files) {
    const dir = file.name.includes('/') ? file.name.slice(0, file.name.lastIndexOf('/')) : '';
    ensureFolder(dir).children.push({
      name: basename(file.name), path: file.name, isFolder: false, file, children: [],
    });
  }
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) =>
      a.isFolder === b.isFolder ? a.name.localeCompare(b.name) : a.isFolder ? -1 : 1,
    );
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(root.children);
  return root.children;
}

export default function FileSidebar(props: FileSidebarProps) {
  const {
    files, folders, activeFileId, projectName, isOpen, isDesktop, onClose, onSelect,
    onDelete, onRename, onNew, onImportDevice, onImportGitHub, onRenameFolder,
    onDeleteFolder, onDuplicate, onPasteFile, onToast, panel, onPanelChange,
    diagnostics, snapshots, onJump, onSaveSnapshot, onRestoreSnapshot, onDeleteSnapshot,
    onMoveFile, onMoveFolder, onReplaceAll, projects, activeProjectId,
    onSwitchProject, onCreateProject, onDeleteProject, onRenameProject,
  } = props;
  const t = useT();
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tree = useMemo(() => buildTree(files, folders), [files, folders]);
  const totalBytes = useMemo(
    () => files.reduce((sum, f) => sum + new Blob([f.content]).size, 0),
    [files],
  );
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return files.filter((f) => f.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  }, [files, searchQuery]);

  const toggleFolder = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path); else next.add(path);
      return next;
    });

  useEffect(() => {
    const handler = () => {
      const active = files.find((f) => f.id === activeFileId);
      if (active) startRenameFile(active);
    };
    window.addEventListener('firefly:rename-active', handler);
    return () => window.removeEventListener('firefly:rename-active', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, activeFileId]);

  const startRenameFile = (file: EditorFile) => {
    setEditingKey(`file:${file.id}`);
    setEditingName(basename(file.name));
    setEditError(null);
  };
  const startRenameFolder = (path: string) => {
    setEditingKey(`folder:${path}`);
    setEditingName(basename(path));
    setEditError(null);
  };
  const confirmRename = (node: TreeNode) => {
    const name = editingName.trim();
    if (!name) { setEditError('名称不能为空'); return; }
    const parent = node.path.includes('/') ? node.path.slice(0, node.path.lastIndexOf('/')) : '';
    const target = parent ? `${parent}/${name}` : name;
    const error = node.isFolder
      ? onRenameFolder(node.path, target)
      : onRename(node.file!.id, target);
    if (error) setEditError(error);
    else { setEditingKey(null); setEditError(null); }
  };

  const copyText = async (text: string, msg: string) => {
    try { await navigator.clipboard.writeText(text); onToast(msg); }
    catch { onToast('复制失败，浏览器未授权剪贴板'); }
  };

  const moveTargets = (currentDir: string, move: (dir: string) => void, excludeSubtree?: string) =>
    ['', ...new Set(folders)]
      .filter((dir) => dir !== currentDir && !(excludeSubtree && (dir === excludeSubtree || dir.startsWith(`${excludeSubtree}/`))))
      .slice(0, 8)
      .map((dir) => ({ label: `${t('moveTo')} ${dir ? `${dir}/` : t('rootDir')}`, run: () => move(dir) }));

  const fileMenu = (file: EditorFile, x: number, y: number) =>
    setMenu({
      x, y,
      items: [
        { label: t('open'), run: () => { onSelect(file.id); if (!isDesktop) onClose(); } },
        { label: t('rename'), hint: 'F2', run: () => startRenameFile(file) },
        { label: t('duplicate'), run: () => onDuplicate(file.id) },
        { separator: true, label: '', run: () => {} },
        { label: t('copyContent'), run: () => void copyText(file.content, `已复制 ${basename(file.name)} 的内容`) },
        { label: t('copyPath'), run: () => void copyText(file.name, '已复制路径') },
        { label: t('downloadFile'), run: () => void exportSingleFile(file) },
        { separator: true, label: '', run: () => {} },
        ...moveTargets(file.name.includes('/') ? file.name.slice(0, file.name.lastIndexOf('/')) : '', (dir) => {
          const err = onMoveFile(file.id, dir);
          onToast(err ?? `已移动到 ${dir || '根目录'}`);
        }),
        { separator: true, label: '', run: () => {} },
        { label: t('delete'), danger: true, run: () => setConfirmKey(`file:${file.id}`) },
      ],
    });

  const folderMenu = (path: string, x: number, y: number) =>
    setMenu({
      x, y,
      items: [
        { label: t('newFileHere'), run: () => onNew(path, 'file') },
        { label: t('newFolderHere'), run: () => onNew(path, 'folder') },
        { label: t('pasteAsFile'), run: () => onPasteFile(path) },
        { separator: true, label: '', run: () => {} },
        { label: t('renameFolder'), run: () => startRenameFolder(path) },
        { label: t('copyPath'), run: () => void copyText(path, '已复制路径') },
        { separator: true, label: '', run: () => {} },
        ...moveTargets(path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '', (dir) => {
          const err = onMoveFolder(path, dir);
          onToast(err ?? `已移动到 ${dir || '根目录'}`);
        }, path),
        { separator: true, label: '', run: () => {} },
        { label: t('deleteFolder'), danger: true, run: () => setConfirmKey(`folder:${path}`) },
      ],
    });

  const blankMenu = (x: number, y: number) =>
    setMenu({
      x, y,
      items: [
        { label: t('newFile'), run: () => onNew('', 'file') },
        { label: t('newFolder'), run: () => onNew('', 'folder') },
        { label: t('pasteAsFile'), run: () => onPasteFile('') },
        { separator: true, label: '', run: () => {} },
        { label: t('importLocalFile'), run: () => fileInputRef.current?.click() },
        { label: t('githubImport'), run: onImportGitHub },
        { label: t('collapseAll'), run: () => setCollapsed(new Set(folders)) },
        { label: t('expandAll'), run: () => setCollapsed(new Set()) },
      ],
    });

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const key = node.isFolder ? `folder:${node.path}` : `file:${node.file!.id}`;
    const isEditing = editingKey === key;
    const confirming = confirmKey === key;
    const isCollapsed = node.isFolder && collapsed.has(node.path);
    const isActive = !node.isFolder && node.file!.id === activeFileId;
    const openMenu = (x: number, y: number) =>
      node.isFolder ? folderMenu(node.path, x, y) : fileMenu(node.file!, x, y);

    return (
      <div key={key}>
        <div
          className={[
            'group flex min-h-[34px] items-center gap-1.5 rounded-md pr-1 text-sm transition-colors',
            dropTarget === node.path && node.isFolder
              ? 'bg-[#fff0e6] outline outline-1 outline-[var(--volc-blue)] dark:bg-white/10'
              : isActive
                ? 'bg-[#e6e5e0] font-medium text-[#26251e] dark:bg-white/10 dark:text-[#eceade]'
                : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/5',
          ].join(' ')}
          style={{ paddingLeft: 6 + depth * 14 }}
          draggable={!isEditing && !confirming}
          onDragStart={(e) => {
            e.dataTransfer.setData('application/x-firefly', JSON.stringify(
              node.isFolder ? { type: 'folder', path: node.path } : { type: 'file', id: node.file!.id },
            ));
            e.dataTransfer.effectAllowed = 'move';
          }}
          onDragOver={node.isFolder ? (e) => { e.preventDefault(); setDropTarget(node.path); } : undefined}
          onDragLeave={node.isFolder ? () => setDropTarget((t) => (t === node.path ? null : t)) : undefined}
          onDrop={node.isFolder ? (e) => {
            e.preventDefault(); e.stopPropagation(); setDropTarget(null);
            try {
              const data = JSON.parse(e.dataTransfer.getData('application/x-firefly'));
              const err = data.type === 'file' ? onMoveFile(data.id, node.path) : onMoveFolder(data.path, node.path);
              onToast(err ?? `已移动到 ${node.path}/`);
            } catch { /* not our drag */ }
          } : undefined}
          onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openMenu(e.clientX, e.clientY); }}
          {...longPressHandlers(openMenu)}
        >
          {node.isFolder ? (
            <>
              <button
                onClick={() => toggleFolder(node.path)}
                className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left"
                aria-expanded={!isCollapsed}
              >
                <ChevronRight
                  size={14}
                  className={`shrink-0 text-stone-400 transition-transform ${isCollapsed ? '' : 'rotate-90'}`}
                />
                {isCollapsed
                  ? <Folder size={16} className="shrink-0 text-[#c08532]" fill="#f3d9ae" />
                  : <FolderOpenIcon size={16} className="shrink-0 text-[#c08532]" fill="#f3d9ae" />}
                {isEditing ? null : <span className="truncate font-medium">{node.name}</span>}
                {!isEditing && (
                  <span className="shrink-0 text-[10px] text-stone-400">
                    {node.children.length || ''}
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <span className="w-[14px] shrink-0" />
              <FileIcon name={node.name} />
              {!isEditing && !confirming && (
                <button
                  onClick={() => { onSelect(node.file!.id); if (!isDesktop) onClose(); }}
                  className="min-w-0 flex-1 truncate py-1.5 text-left"
                  title={node.path}
                >
                  {node.name}
                </button>
              )}
            </>
          )}
          {isEditing && (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <input
                value={editingName}
                onChange={(e) => { setEditingName(e.target.value); setEditError(null); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmRename(node);
                  if (e.key === 'Escape') setEditingKey(null);
                }}
                onFocus={(e) => {
                  const dot = e.target.value.lastIndexOf('.');
                  e.target.setSelectionRange(0, dot > 0 && !node.isFolder ? dot : e.target.value.length);
                }}
                className="min-w-0 flex-1 rounded border border-[var(--volc-blue)] bg-white px-1.5 py-1 text-sm outline-none dark:bg-black/30"
                autoFocus
              />
              <button onClick={() => confirmRename(node)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" aria-label="确认重命名">
                <Check size={15} />
              </button>
            </div>
          )}
          {confirming && (
            <div className="flex flex-1 items-center gap-2 py-1 text-xs">
              <span className="flex-1 truncate text-red-500">
                删除{node.isFolder ? '文件夹及其中文件' : ''} {node.name}？
              </span>
              <button
                onClick={() => {
                  if (node.isFolder) onDeleteFolder(node.path); else onDelete(node.file!.id);
                  setConfirmKey(null);
                }}
                className="rounded-md bg-red-500 px-2.5 py-1.5 font-medium text-white"
              >删除</button>
              <button onClick={() => setConfirmKey(null)} className="rounded-md bg-stone-100 px-2.5 py-1.5 dark:bg-white/10">取消</button>
            </div>
          )}
          {!isEditing && !confirming && node.isFolder && (
            <span className="hidden shrink-0 gap-0.5 group-hover:flex">
              <button onClick={() => onNew(node.path, 'file')} className="flex h-7 w-7 items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" aria-label="在此新建文件" title="新建文件">
                <FilePlus2 size={14} />
              </button>
              <button onClick={() => onNew(node.path, 'folder')} className="flex h-7 w-7 items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/10" aria-label="在此新建文件夹" title="新建文件夹">
                <FolderPlus size={14} />
              </button>
              <button onClick={() => setConfirmKey(key)} className="flex h-7 w-7 items-center justify-center rounded hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" aria-label="删除文件夹" title="删除">
                <Trash2 size={14} />
              </button>
            </span>
          )}
        </div>
        {isEditing && editError && (
          <p className="mt-0.5 text-xs text-red-500" style={{ paddingLeft: 36 + depth * 14 }}>{editError}</p>
        )}
        {node.isFolder && !isCollapsed && node.children.length > 0 && (
          <div
            className="ml-[13px] border-l border-[#e6e5e0] dark:border-[#35342c]"
            style={{ marginLeft: 13 + depth * 14 }}
          >
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
        {node.isFolder && !isCollapsed && node.children.length === 0 && (
          <p className="py-1 text-[11px] italic text-stone-400" style={{ paddingLeft: 44 + depth * 14 }}>
            {t('emptyFolder')}
          </p>
        )}
      </div>
    );
  };

  const panelContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--volc-border-light)] px-4 dark:border-[var(--volc-border-dark)]">
        <div className="relative min-w-0">
          <button
            onClick={() => setProjectMenuOpen((v) => !v)}
            className="flex max-w-full items-center gap-1 rounded-md px-1 py-0.5 text-left transition hover:bg-stone-100 dark:hover:bg-white/5"
            title="切换项目"
          >
            <span className="truncate text-sm font-semibold">{projectName}</span>
            <ChevronDown size={14} className={`shrink-0 text-stone-400 transition-transform ${projectMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          <p className="flex items-center gap-1 px-1 text-[11px] text-stone-400"><NumberFlow value={files.length} /> {t('filesCount')} · {formatBytes(totalBytes)}</p>
          {projectMenuOpen && (
            <div className="glass absolute left-0 top-full z-[60] mt-1 w-64 overflow-hidden rounded-xl border border-[var(--volc-border-light)] py-1.5 shadow-[0_12px_40px_rgba(38,37,30,0.18)] dark:border-[var(--volc-border-dark)]">
              <p className="px-3 pb-1 pt-1.5 text-[11px] font-medium text-stone-400">项目</p>
              {[{ id: activeProjectId, name: projectName, files }, ...projects.filter((p) => p.id !== activeProjectId)].map((proj) => (
                <div key={proj.id} className="group flex items-center gap-1 px-2">
                  <button
                    onClick={() => { onSwitchProject(proj.id); setProjectMenuOpen(false); }}
                    className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition hover:bg-stone-100 dark:hover:bg-white/5 ${proj.id === activeProjectId ? 'font-semibold text-[var(--volc-blue)]' : ''}`}
                  >
                    <FolderOpen size={15} className="shrink-0 text-[#c08532]" />
                    <span className="min-w-0 flex-1 truncate">{proj.name}</span>
                    <span className="shrink-0 text-[11px] text-stone-400">{proj.files.length} 文件</span>
                    {proj.id === activeProjectId && <Check size={14} className="shrink-0" />}
                  </button>
                  <button
                    onClick={() => {
                      const name = window.prompt('项目新名字', proj.name);
                      if (name) onRenameProject(proj.id, name);
                    }}
                    className="hidden h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-black/5 group-hover:flex dark:hover:bg-white/10"
                    aria-label="重命名项目"
                  ><Pencil size={13} /></button>
                  {proj.id !== activeProjectId && (
                    <button
                      onClick={() => { if (window.confirm(`删除项目「${proj.name}」？`)) onDeleteProject(proj.id); }}
                      className="hidden h-7 w-7 shrink-0 items-center justify-center rounded hover:bg-red-50 hover:text-red-500 group-hover:flex dark:hover:bg-red-500/10"
                      aria-label="删除项目"
                    ><Trash2 size={13} /></button>
                  )}
                </div>
              ))}
              <div className="mt-1 flex items-center gap-1 border-t border-[var(--volc-border-light)] px-2 pt-2 dark:border-[var(--volc-border-dark)]">
                <input
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newProjectName.trim()) {
                      onCreateProject(newProjectName); setNewProjectName(''); setProjectMenuOpen(false);
                    }
                  }}
                  placeholder="新项目名字"
                  className="min-w-0 flex-1 rounded-lg border border-[var(--volc-border-light)] bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-black/20"
                />
                <button
                  onClick={() => {
                    if (!newProjectName.trim()) return;
                    onCreateProject(newProjectName); setNewProjectName(''); setProjectMenuOpen(false);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--volc-blue)] text-white transition hover:bg-[#d04200] active:scale-95"
                  aria-label="新建项目"
                ><Plus size={16} /></button>
              </div>
            </div>
          )}
        </div>
        {!isDesktop && (
          <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-white/5" aria-label="关闭文件列表">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="grid shrink-0 grid-cols-5 gap-0.5 border-b border-[var(--volc-border-light)] px-3 py-2 dark:border-[var(--volc-border-dark)]" role="tablist" aria-label="侧边栏面板">
        {([['files', t('files')], ['search', t('search')], ['outline', t('outline')], ['problems', diagnostics.length ? `${t('problems')} ${diagnostics.length}` : t('problems')], ['history', t('history')]] as [SidePanel, string][]).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={panel === key}
            onClick={() => onPanelChange(key)}
            className={[
              'min-w-0 truncate rounded-lg px-0.5 py-1.5 text-[11px] font-medium transition-colors',
              panel === key
                ? 'bg-[#26251e] text-[#f7f7f4] dark:bg-[#eceade] dark:text-[#26251e]'
                : 'text-stone-500 hover:bg-[#efeee8] dark:text-stone-400 dark:hover:bg-white/5',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {panel === 'outline' && (
        <div className="min-h-0 flex-1">
          <OutlinePanel
            file={files.find((f) => f.id === activeFileId) ?? null}
            onJump={(id, pos) => { onJump(id, pos); if (!isDesktop) onClose(); }}
          />
        </div>
      )}
      {panel === 'search' && (
        <div className="min-h-0 flex-1">
          <SearchPanel files={files} onReplaceAll={onReplaceAll} onJump={(id, pos) => { onJump(id, pos); if (!isDesktop) onClose(); }} />
        </div>
      )}
      {panel === 'problems' && (
        <div className="min-h-0 flex-1">
          <ProblemsPanel diagnostics={diagnostics} onJump={(id, pos) => { onJump(id, pos); if (!isDesktop) onClose(); }} />
        </div>
      )}
      {panel === 'history' && (
        <div className="min-h-0 flex-1">
          <HistoryPanel snapshots={snapshots} onSave={onSaveSnapshot} onRestore={onRestoreSnapshot} onDelete={onDeleteSnapshot} />
        </div>
      )}
      {panel === 'files' && (
        <div
          className="min-h-0 flex-1 overflow-y-auto p-3"
          onContextMenu={(e) => { e.preventDefault(); blankMenu(e.clientX, e.clientY); }}
        >
          <div className="mb-3 grid grid-cols-4 gap-2">
            <button onClick={() => onNew('', 'file')} className="flex flex-col items-center gap-1 rounded-lg bg-[var(--volc-blue)] px-1 py-2.5 text-xs font-medium text-white transition hover:bg-[#d04200] active:scale-[0.98]">
              <FilePlus2 size={16} />{t('newFile')}
            </button>
            <button onClick={() => onNew('', 'folder')} className="flex flex-col items-center gap-1 rounded-lg border border-[var(--volc-border-light)] px-1 py-2.5 text-xs font-medium transition hover:bg-stone-50 active:scale-[0.98] dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5">
              <FolderPlus size={16} />{t('folder')}
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1 rounded-lg border border-[var(--volc-border-light)] px-1 py-2.5 text-xs font-medium transition hover:bg-stone-50 active:scale-[0.98] dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5">
              <FolderOpen size={16} />{t('importLocal')}
            </button>
            <button onClick={onImportGitHub} className="flex flex-col items-center gap-1 rounded-lg border border-[var(--volc-border-light)] px-1 py-2.5 text-xs font-medium transition hover:bg-stone-50 active:scale-[0.98] dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5">
              <Github size={16} />GitHub
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".html,.htm,.css,.js,.mjs,.jsx,.ts,.tsx,.json,.md,.txt,.xml,.svg,.yml,.yaml,.zip"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onImportDevice(e.target.files);
              e.target.value = '';
            }}
          />

          <div className="relative mb-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('filterFiles')}
              className="w-full rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:focus:border-[var(--volc-cyan)]"
            />
          </div>

          {searchResults ? (
            <div className="space-y-0.5">
              {searchResults.map((file) => (
                <button
                  key={file.id}
                  onClick={() => { onSelect(file.id); if (!isDesktop) onClose(); }}
                  onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); fileMenu(file, e.clientX, e.clientY); }}
                  {...longPressHandlers((x, y) => fileMenu(file, x, y))}
                  className={[
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                    file.id === activeFileId
                      ? 'bg-[#e6e5e0] font-medium dark:bg-white/10'
                      : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/5',
                  ].join(' ')}
                >
                  <FileIcon name={file.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{basename(file.name)}</span>
                    <span className="block truncate text-[11px] text-stone-400">{file.name}</span>
                  </span>
                </button>
              ))}
              {searchResults.length === 0 && (
                <p className="py-8 text-center text-sm text-stone-400">没有匹配的文件</p>
              )}
            </div>
          ) : (
            <div className="space-y-px" role="tree" aria-label="项目文件">
              {tree.map((node) => renderNode(node, 0))}
              {tree.length === 0 && (
                <p className="py-8 text-center text-sm text-stone-400">项目是空的，点上方「新建文件」开始</p>
              )}
              <p className="px-2 pb-1 pt-3 text-[11px] leading-relaxed text-stone-400">
                {t('treeHint')}
              </p>
            </div>
          )}
        </div>
      )}
      {panel === 'files' && (
        <div className="shrink-0 space-y-2 border-t border-[var(--volc-border-light)] p-3 dark:border-[var(--volc-border-dark)]">
          <button
            onClick={() => {
              const file = files.find((f) => f.id === activeFileId);
              if (file) void exportSingleFile(file);
            }}
            disabled={!activeFileId}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--volc-border-light)] py-2.5 text-sm transition hover:bg-stone-50 active:scale-[0.98] disabled:opacity-40 dark:border-[var(--volc-border-dark)] dark:hover:bg-white/5"
          >
            <Download size={16} />{t('exportCurrent')}
          </button>
          <button
            onClick={() => void exportProjectZip(files, projectName)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#26251e] py-2.5 text-sm font-medium text-[#f7f7f4] transition hover:bg-black active:scale-[0.98] dark:bg-[#eceade] dark:text-[#26251e]"
          >
            <Archive size={16} />{t('exportZip')}
          </button>
        </div>
      )}
      {menu && <ContextMenu menu={menu} onClose={() => setMenu(null)} />}
    </div>
  );

  if (isDesktop) {
    return (
      <aside className="w-72 shrink-0 border-r border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
        {panelContent}
      </aside>
    );
  }
  return (
    <>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose}
        />
      )}
      <motion.aside
        initial={false}
        animate={{ x: isOpen ? 0 : '-105%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 36 }}
        className="fixed left-0 top-0 z-50 h-full w-[85vw] max-w-80 bg-[var(--volc-surface-light)] shadow-2xl dark:bg-[var(--volc-surface-dark)]"
        aria-hidden={!isOpen}
      >
        {panelContent}
      </motion.aside>
    </>
  );
}
