import { EditorFile } from './fileHelpers';

export interface Snapshot {
  id: string;
  time: number;
  label: string;
  projectName: string;
  files: EditorFile[];
}

const KEY = 'mobile-ide:snapshots';
const MAX = 20;

export function listSnapshots(): Snapshot[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Snapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveSnapshot(label: string, projectName: string, files: EditorFile[]): Snapshot[] {
  const snap: Snapshot = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: Date.now(),
    label,
    projectName,
    files: JSON.parse(JSON.stringify(files)) as EditorFile[],
  };
  const next = [snap, ...listSnapshots()].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* quota */ }
  return next;
}

export function deleteSnapshot(id: string): Snapshot[] {
  const next = listSnapshots().filter((s) => s.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
