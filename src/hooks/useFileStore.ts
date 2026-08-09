import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  EditorFile,
  createDefaultFile,
  generateUniqueFilename,
  getLanguageFromFilename,
} from '@/utils/fileHelpers';

interface FileState {
  files: EditorFile[];
  activeFileId: string | null;
  sidebarOpen: boolean;
  createFile: (name?: string) => void;
  updateFile: (id: string, content: string) => void;
  renameFile: (id: string, name: string) => void;
  deleteFile: (id: string) => void;
  setActiveFile: (id: string) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'mobile-ide-files';

export const useFileStore = create<FileState>()(
  persist(
    (set, get) => ({
      files: [],
      activeFileId: null,
      sidebarOpen: false,
      createFile: (name) => {
        const id = uuidv4();
        const existingNames = get().files.map((f) => f.name);
        const fileName = name?.trim() || generateUniqueFilename(existingNames, 'untitled', '.html');
        const newFile: EditorFile = {
          id,
          name: fileName,
          content: '',
          language: getLanguageFromFilename(fileName),
          isDirty: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        if (!name) {
          newFile.content = createDefaultFile(id).content;
        }
        set((state) => ({
          files: [...state.files, newFile],
          activeFileId: id,
        }));
      },
      updateFile: (id, content) => {
        set((state) => ({
          files: state.files.map((f) => {
            if (f.id !== id) return f;
            if (f.content === content) return f;
            return { ...f, content, isDirty: true, updatedAt: Date.now() };
          }),
        }));
      },
      renameFile: (id, name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        set((state) => ({
          files: state.files.map((f) =>
            f.id === id
              ? { ...f, name: trimmed, language: getLanguageFromFilename(trimmed), updatedAt: Date.now() }
              : f
          ),
        }));
      },
      deleteFile: (id) => {
        set((state) => {
          const remaining = state.files.filter((f) => f.id !== id);
          const nextActive = remaining.length > 0 ? remaining[Math.max(0, remaining.length - 1)].id : null;
          return {
            files: remaining,
            activeFileId: state.activeFileId === id ? nextActive : state.activeFileId,
          };
        });
      },
      setActiveFile: (id) => {
        set({ activeFileId: id });
      },
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        files: state.files.map((f) => ({ ...f, isDirty: false })),
        activeFileId: state.activeFileId,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.files = state.files.map((f) => ({ ...f, isDirty: false }));
        if (state.files.length === 0) {
          const id = uuidv4();
          state.files = [createDefaultFile(id)];
          state.activeFileId = id;
        }
      },
    }
  )
);
