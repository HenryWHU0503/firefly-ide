import type { EditorState } from '@codemirror/state';

/** Per-file editor states, so tab switches keep undo history and selection. */
export const editorStateCache = new Map<string, EditorState>();

export function forgetEditorState(id: string) {
  editorStateCache.delete(id);
}
