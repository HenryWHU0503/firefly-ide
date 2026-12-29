import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  EditorFile,
  createDefaultProject,
  generateUniqueFilename,
  getLanguageFromFilename,
  normalizePath,
  templateFor,
  validateFilename,
} from '@/utils/fileHelpers';
import { debouncedStorage } from '@/utils/storage';

function ensureParents(folders: string[], ...paths: string[]): string[] {
  const set = new Set(folders);
  for (const path of paths) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join('/'));
  }
  return [...set].sort();
}

function foldersFromFiles(files: EditorFile[]): string[] {
  return ensureParents([], ...files.map((f) => f.name));
}

export interface ProjectSnapshot {
  id: string;
  name: string;
  files: EditorFile[];
  folders: string[];
  openFileIds: string[];
  activeFileId: string | null;
  updatedAt: number;
}

interface TrashSnapshot {
  label: string;
  files: EditorFile[];
  folders: string[];
  openFileIds: string[];
  activeFileId: string | null;
}

interface FileState {
  projects: ProjectSnapshot[];
  activeProjectId: string;
  trash: TrashSnapshot | null;
  files: EditorFile[];
  /** Explicit (possibly empty) folders, project-relative paths. */
  folders: string[];
  openFileIds: string[];
  activeFileId: string | null;
  projectName: string;
  savedAt: number | null;
  createFile: (name?: string) => string | null;
  updateFile: (id: string, content: string) => void;
  renameFile: (id: string, name: string) => string | null;
  deleteFile: (id: string) => void;
  openFile: (id: string) => void;
  closeFile: (id: string) => void;
  setActiveFile: (id: string) => void;
  importFiles: (incoming: Omit<EditorFile, 'id'>[], mode: 'merge' | 'replace', projectName?: string) => number;
  createFolder: (path: string) => string | null;
  renameFolder: (oldPath: string, newPath: string) => string | null;
  deleteFolder: (path: string) => void;
  duplicateFile: (id: string) => void;
  createFileWithContent: (name: string, content: string) => string | null;
  reorderOpenFiles: (ids: string[]) => void;
  closeOtherTabs: (id: string) => void;
  moveFile: (id: string, targetDir: string) => string | null;
  moveFolder: (path: string, targetDir: string) => string | null;
  undoDelete: () => boolean;
  replaceInFiles: (query: string, replacement: string) => number;
  switchProject: (id: string) => void;
  createProject: (name: string) => void;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
}

export const useFileStore = create<FileState>()(
  persist(
    (set, get) => ({
      files: [],
      folders: [],
      openFileIds: [],
      activeFileId: null,
      projectName: '我的项目',
      savedAt: null,
      projects: [],
      activeProjectId: 'default',
      trash: null,

      // internal helpers are attached via closure below

      createFile: (name) => {
        const existing = get().files.map((f) => f.name);
        const fileName = name?.trim()
          ? normalizePath(name.trim())
          : generateUniqueFilename(existing, 'untitled', '.html');
        if (!fileName) return '路径不合法';
        const error = validateFilename(fileName, existing, undefined, get().files);
        if (error) return error;
        const now = Date.now();
        const file: EditorFile = {
          id: uuidv4(),
          name: fileName,
          content: templateFor(fileName),
          language: getLanguageFromFilename(fileName),
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({
          files: [...s.files, file],
          folders: ensureParents(s.folders, fileName),
          openFileIds: [...s.openFileIds, file.id],
          activeFileId: file.id,
        }));
        return null;
      },

      updateFile: (id, content) => {
        set((s) => ({
          files: s.files.map((f) =>
            f.id === id && f.content !== content
              ? { ...f, content, updatedAt: Date.now() }
              : f,
          ),
        }));
      },

      renameFile: (id, name) => {
        const normalized = normalizePath(name.trim());
        if (!normalized) return '路径不合法';
        const error = validateFilename(normalized, [], id, get().files);
        if (error) return error;
        set((s) => ({
          files: s.files.map((f) =>
            f.id === id
              ? { ...f, name: normalized, language: getLanguageFromFilename(normalized), updatedAt: Date.now() }
              : f,
          ),
        }));
        return null;
      },

      deleteFile: (id) => {
        const target = get().files.find((f) => f.id === id);
        if (target) {
          const s = get();
          set({ trash: { label: target.name, files: s.files, folders: s.folders, openFileIds: s.openFileIds, activeFileId: s.activeFileId } });
        }
        set((s) => {
          const files = s.files.filter((f) => f.id !== id);
          const openFileIds = s.openFileIds.filter((x) => x !== id);
          const activeFileId =
            s.activeFileId === id ? (openFileIds[openFileIds.length - 1] ?? files[0]?.id ?? null) : s.activeFileId;
          return { files, openFileIds, activeFileId };
        });
      },

      openFile: (id) => {
        set((s) => ({
          openFileIds: s.openFileIds.includes(id) ? s.openFileIds : [...s.openFileIds, id],
          activeFileId: id,
        }));
      },

      /** Close the tab only — the file stays in the project. */
      closeFile: (id) => {
        set((s) => {
          const idx = s.openFileIds.indexOf(id);
          const openFileIds = s.openFileIds.filter((x) => x !== id);
          const activeFileId =
            s.activeFileId === id
              ? (openFileIds[Math.min(idx, openFileIds.length - 1)] ?? null)
              : s.activeFileId;
          return { openFileIds, activeFileId };
        });
      },

      setActiveFile: (id) => get().openFile(id),

      importFiles: (incoming, mode, projectName) => {
        const now = Date.now();
        const withIds: EditorFile[] = incoming.map((f) => ({ ...f, id: uuidv4() }));
        if (mode === 'replace') {
          const entry =
            withIds.find((f) => f.name.toLowerCase() === 'index.html') ??
            withIds.find((f) => f.language === 'html') ??
            withIds[0];
          set({
            files: withIds,
            folders: foldersFromFiles(withIds),
            openFileIds: entry ? [entry.id] : [],
            activeFileId: entry?.id ?? null,
            projectName: projectName ?? get().projectName,
          });
          return withIds.length;
        }
        // merge: rename on collision instead of overwriting
        const existing = new Set(get().files.map((f) => f.name.toLowerCase()));
        const merged = withIds.map((f) => {
          let name = f.name;
          let n = 1;
          while (existing.has(name.toLowerCase())) {
            const dot = f.name.lastIndexOf('.');
            name = dot > 0 ? `${f.name.slice(0, dot)}-${n}${f.name.slice(dot)}` : `${f.name}-${n}`;
            n++;
          }
          existing.add(name.toLowerCase());
          return { ...f, name, updatedAt: now };
        });
        set((s) => ({
          files: [...s.files, ...merged],
          folders: ensureParents(s.folders, ...merged.map((f) => f.name)),
          openFileIds: merged[0] ? [...s.openFileIds, merged[0].id] : s.openFileIds,
          activeFileId: merged[0]?.id ?? s.activeFileId,
        }));
        return merged.length;
      },

      createFolder: (path) => {
        const normalized = normalizePath(path.trim());
        if (!normalized) return '文件夹路径不合法';
        if (/[\\:*?"<>|]/.test(normalized)) return '文件夹名不能包含 \\ : * ? " < > |';
        const lower = normalized.toLowerCase();
        if (get().folders.some((f) => f.toLowerCase() === lower)) return '文件夹已存在';
        if (get().files.some((f) => f.name.toLowerCase() === lower)) return '已存在同名文件';
        set((s) => ({ folders: [...new Set(ensureParents(s.folders, `${normalized}/.keep`).filter((f) => f !== `${normalized}/.keep`).concat(normalized))].sort() }));
        return null;
      },

      renameFolder: (oldPath, newPath) => {
        const normalized = normalizePath(newPath.trim());
        if (!normalized) return '文件夹路径不合法';
        if (normalized === oldPath) return null;
        const lower = normalized.toLowerCase();
        if (get().folders.some((f) => f !== oldPath && f.toLowerCase() === lower)) return '文件夹已存在';
        if (get().files.some((f) => f.name.toLowerCase() === lower || f.name.toLowerCase().startsWith(`${lower}/`))) {
          return '目标位置已有同名文件';
        }
        const move = (p: string) => (p === oldPath ? normalized : p.startsWith(`${oldPath}/`) ? normalized + p.slice(oldPath.length) : p);
        set((s) => ({
          folders: [...new Set(ensureParents(s.folders.map(move), `${normalized}/.keep`))].filter((f) => f !== `${normalized}/.keep`),
          files: s.files.map((f) => (f.name.startsWith(`${oldPath}/`) ? { ...f, name: move(f.name), updatedAt: Date.now() } : f)),
        }));
        return null;
      },

      deleteFolder: (path) => {
        const s0 = get();
        set({ trash: { label: `${path}/`, files: s0.files, folders: s0.folders, openFileIds: s0.openFileIds, activeFileId: s0.activeFileId } });
        set((s) => {
          const files = s.files.filter((f) => !f.name.startsWith(`${path}/`));
          const ids = new Set(files.map((f) => f.id));
          const openFileIds = s.openFileIds.filter((id) => ids.has(id));
          return {
            files,
            folders: s.folders.filter((f) => f !== path && !f.startsWith(`${path}/`)),
            openFileIds,
            activeFileId: s.activeFileId && ids.has(s.activeFileId) ? s.activeFileId : (openFileIds[openFileIds.length - 1] ?? files[0]?.id ?? null),
          };
        });
      },

      duplicateFile: (id) => {
        const src = get().files.find((f) => f.id === id);
        if (!src) return;
        const existing = new Set(get().files.map((f) => f.name.toLowerCase()));
        const dot = src.name.lastIndexOf('.');
        const slash = src.name.lastIndexOf('/');
        let name = dot > slash ? `${src.name.slice(0, dot)}-副本${src.name.slice(dot)}` : `${src.name}-副本`;
        let n = 2;
        while (existing.has(name.toLowerCase())) {
          name = dot > slash ? `${src.name.slice(0, dot)}-副本${n}${src.name.slice(dot)}` : `${src.name}-副本${n}`;
          n++;
        }
        const now = Date.now();
        const file: EditorFile = { ...src, id: uuidv4(), name, createdAt: now, updatedAt: now };
        set((s) => ({ files: [...s.files, file], openFileIds: [...s.openFileIds, file.id], activeFileId: file.id }));
      },

      reorderOpenFiles: (ids) => set({ openFileIds: ids }),

      closeOtherTabs: (id) => set({ openFileIds: [id], activeFileId: id }),

      createFileWithContent: (name, content) => {
        const fileName = normalizePath(name.trim());
        if (!fileName) return '路径不合法';
        const error = validateFilename(fileName, [], undefined, get().files);
        if (error) return error;
        const now = Date.now();
        const file: EditorFile = {
          id: uuidv4(), name: fileName, content,
          language: getLanguageFromFilename(fileName), createdAt: now, updatedAt: now,
        };
        set((s) => ({
          files: [...s.files, file],
          folders: ensureParents(s.folders, fileName),
          openFileIds: [...s.openFileIds, file.id],
          activeFileId: file.id,
        }));
        return null;
      },

      undoDelete: () => {
        const trash = get().trash;
        if (!trash) return false;
        set({
          files: trash.files, folders: trash.folders,
          openFileIds: trash.openFileIds, activeFileId: trash.activeFileId,
          trash: null,
        });
        return true;
      },

      moveFile: (id, targetDir) => {
        const file = get().files.find((f) => f.id === id);
        if (!file) return '文件不存在';
        const base = file.name.split('/').pop()!;
        const dest = targetDir ? `${targetDir}/${base}` : base;
        if (dest === file.name) return null;
        if (get().files.some((f) => f.id !== id && f.name.toLowerCase() === dest.toLowerCase())) {
          return `目标文件夹已有 ${base}`;
        }
        set((s) => ({
          files: s.files.map((f) => (f.id === id ? { ...f, name: dest, updatedAt: Date.now() } : f)),
          folders: ensureParents(s.folders, dest),
        }));
        return null;
      },

      moveFolder: (path, targetDir) => {
        const base = path.split('/').pop()!;
        const dest = targetDir ? `${targetDir}/${base}` : base;
        if (dest === path) return null;
        if (targetDir === path || targetDir.startsWith(`${path}/`)) return '不能把文件夹拖进自己里面';
        return get().renameFolder(path, dest);
      },

      replaceInFiles: (query, replacement) => {
        if (!query) return 0;
        const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(escaped, 'gi');
        let count = 0;
        set((s) => ({
          files: s.files.map((f) => {
            const matches = f.content.match(re);
            if (!matches) return f;
            count += matches.length;
            return { ...f, content: f.content.replace(re, replacement), updatedAt: Date.now() };
          }),
        }));
        return count;
      },

      switchProject: (id) => {
        const s = get();
        if (id === s.activeProjectId) return;
        const current: ProjectSnapshot = {
          id: s.activeProjectId, name: s.projectName, files: s.files, folders: s.folders,
          openFileIds: s.openFileIds, activeFileId: s.activeFileId, updatedAt: Date.now(),
        };
        const projects = [...s.projects.filter((p) => p.id !== s.activeProjectId), current];
        const target = projects.find((p) => p.id === id);
        if (!target) return;
        set({
          projects,
          activeProjectId: target.id,
          projectName: target.name,
          files: target.files, folders: target.folders,
          openFileIds: target.openFileIds, activeFileId: target.activeFileId,
          trash: null,
        });
      },

      createProject: (name) => {
        const s = get();
        const current: ProjectSnapshot = {
          id: s.activeProjectId, name: s.projectName, files: s.files, folders: s.folders,
          openFileIds: s.openFileIds, activeFileId: s.activeFileId, updatedAt: Date.now(),
        };
        const project = createDefaultProject(uuidv4);
        const id = uuidv4();
        set({
          projects: [...s.projects.filter((p) => p.id !== s.activeProjectId), current],
          activeProjectId: id,
          projectName: name.trim() || '新项目',
          files: project, folders: [],
          openFileIds: [project[0].id], activeFileId: project[0].id,
          trash: null,
        });
      },

      deleteProject: (id) => {
        const s = get();
        if (id === s.activeProjectId) return;
        set({ projects: s.projects.filter((p) => p.id !== id) });
      },

      renameProject: (id, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        if (id === get().activeProjectId) set({ projectName: trimmed });
        set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, name: trimmed } : p)) }));
      },
    }),
    {
      name: 'mobile-ide-files-v2',
      storage: createJSONStorage(() =>
        debouncedStorage(600, () => useFileStore.setState({ savedAt: Date.now() })),
      ),
      partialize: (s) => ({
        files: s.files,
        folders: s.folders,
        openFileIds: s.openFileIds,
        activeFileId: s.activeFileId,
        projectName: s.projectName,
        projects: s.projects,
        activeProjectId: s.activeProjectId,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Migrate v1 storage if v2 is empty
        if (state.files.length === 0) {
          try {
            const v1 = JSON.parse(localStorage.getItem('mobile-ide-files') ?? 'null');
            const oldFiles = v1?.state?.files as EditorFile[] | undefined;
            if (oldFiles?.length) {
              state.files = oldFiles;
              state.openFileIds = oldFiles.map((f) => f.id);
              state.activeFileId = v1.state.activeFileId ?? oldFiles[0].id;
              return;
            }
          } catch { /* fall through to default project */ }
          const project = createDefaultProject(uuidv4);
          state.files = project;
          state.openFileIds = [project[0].id];
          state.activeFileId = project[0].id;
        }
        // Drop stale open ids
        const ids = new Set(state.files.map((f) => f.id));
        state.openFileIds = state.openFileIds.filter((id) => ids.has(id));
        if (!state.activeFileId || !ids.has(state.activeFileId)) {
          state.activeFileId = state.openFileIds[0] ?? state.files[0]?.id ?? null;
        }
        if (state.activeFileId && !state.openFileIds.includes(state.activeFileId)) {
          state.openFileIds.push(state.activeFileId);
        }
      },
    },
  ),
);
