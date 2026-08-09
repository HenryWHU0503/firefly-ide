import { useState, useEffect, useCallback } from 'react';
import { EditorView } from '@codemirror/view';
import { Search, ChevronDown, ChevronUp, Replace, X } from 'lucide-react';

interface FindReplaceProps {
  view: EditorView | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function FindReplace({ view, isOpen, onClose }: FindReplaceProps) {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchIndex, setMatchIndex] = useState(0);
  const [matchCount, setMatchCount] = useState(0);
  const [caseSensitive, setCaseSensitive] = useState(false);

  const getText = useCallback(() => {
    return view?.state.doc.toString() ?? '';
  }, [view]);

  const getMatches = useCallback(() => {
    const text = getText();
    if (!findText) return [];
    const matches: number[] = [];
    const query = caseSensitive ? findText : findText.toLowerCase();
    const source = caseSensitive ? text : text.toLowerCase();
    let index = 0;
    while ((index = source.indexOf(query, index)) !== -1) {
      matches.push(index);
      index += Math.max(1, query.length);
    }
    return matches;
  }, [getText, findText, caseSensitive]);

  const updateMatchInfo = useCallback(() => {
    const matches = getMatches();
    setMatchCount(matches.length);
    if (matches.length === 0) {
      setMatchIndex(0);
      return;
    }
    const selection = view?.state.selection.main.from ?? 0;
    const current = matches.findIndex((pos) => pos > selection);
    const idx = current === -1 ? 0 : current;
    setMatchIndex(idx === 0 && matches[idx] < selection ? matches.length : idx);
    setMatchIndex(Math.max(1, Math.min(matches.length, idx === -1 ? 1 : idx + 1)));
  }, [getMatches, view]);

  useEffect(() => {
    if (isOpen) {
      updateMatchInfo();
    }
  }, [findText, caseSensitive, isOpen, updateMatchInfo]);

  const goToMatch = useCallback(
    (matches: number[], index: number) => {
      if (!view || matches.length === 0) return;
      const pos = matches[index];
      const end = pos + findText.length;
      view.dispatch({
        selection: { anchor: pos, head: end },
        scrollIntoView: true,
      });
      view.focus();
      setMatchIndex(index + 1);
    },
    [findText, view]
  );

  const handleFindNext = useCallback(() => {
    const matches = getMatches();
    if (matches.length === 0) return;
    const selection = view?.state.selection.main.to ?? -1;
    const nextIndex = matches.findIndex((pos) => pos >= selection);
    const index = nextIndex === -1 || matches[nextIndex] < selection ? 0 : nextIndex;
    goToMatch(matches, index);
  }, [getMatches, goToMatch, view]);

  const handleFindPrev = useCallback(() => {
    const matches = getMatches();
    if (matches.length === 0) return;
    const selection = view?.state.selection.main.from ?? 0;
    let prevIndex = -1;
    for (let i = 0; i < matches.length; i++) {
      if (matches[i] < selection) prevIndex = i;
      else break;
    }
    const index = prevIndex === -1 ? matches.length - 1 : prevIndex;
    goToMatch(matches, index);
  }, [getMatches, goToMatch, view]);

  const handleReplace = useCallback(() => {
    if (!view || !findText) return;
    const { from, to } = view.state.selection.main;
    const selected = view.state.doc.sliceString(from, to);
    const compare = caseSensitive ? selected : selected.toLowerCase();
    const query = caseSensitive ? findText : findText.toLowerCase();
    if (compare !== query) {
      handleFindNext();
      return;
    }
    view.dispatch({
      changes: { from, to, insert: replaceText },
      selection: { anchor: from + replaceText.length },
    });
    view.focus();
    setTimeout(handleFindNext, 0);
  }, [caseSensitive, findText, handleFindNext, replaceText, view]);

  const handleReplaceAll = useCallback(() => {
    if (!view || !findText) return;
    const text = getText();
    const query = caseSensitive ? findText : findText.toLowerCase();
    const source = caseSensitive ? text : text.toLowerCase();
    const changes: { from: number; to: number; insert: string }[] = [];
    let index = 0;
    while ((index = source.indexOf(query, index)) !== -1) {
      changes.push({ from: index, to: index + findText.length, insert: replaceText });
      index += Math.max(1, replaceText.length);
      if (replaceText.length === 0) index += findText.length;
    }
    if (changes.length === 0) return;
    view.dispatch({ changes });
    view.focus();
    setMatchCount(0);
    setMatchIndex(0);
  }, [caseSensitive, findText, getText, replaceText, view]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-x-0 bottom-14 z-[60] border-t border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Search size={18} className="text-[var(--volc-blue)] dark:text-[var(--volc-cyan)]" />
          <span className="text-sm font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
            查找与替换
          </span>
          {matchCount > 0 && (
            <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">
              {matchIndex} / {matchCount}
            </span>
          )}
          <button
            onClick={onClose}
            className="ml-2 flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="查找"
              className="min-w-0 flex-1 rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2 text-sm text-[var(--volc-text-light)] outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)] dark:focus:border-[var(--volc-cyan)]"
              autoFocus
            />
            <button
              onClick={handleFindPrev}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition-colors active:scale-95 dark:bg-white/5 dark:text-gray-300"
            >
              <ChevronUp size={18} />
            </button>
            <button
              onClick={handleFindNext}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition-colors active:scale-95 dark:bg-white/5 dark:text-gray-300"
            >
              <ChevronDown size={18} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="替换为"
              className="min-w-0 flex-1 rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-bg-light)] px-3 py-2 text-sm text-[var(--volc-text-light)] outline-none focus:border-[var(--volc-blue)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-bg-dark)] dark:text-[var(--volc-text-dark)] dark:focus:border-[var(--volc-cyan)]"
            />
            <button
              onClick={handleReplace}
              className="flex h-10 shrink-0 items-center gap-1 rounded-lg bg-[var(--volc-blue)]/10 px-3 text-sm font-medium text-[var(--volc-blue)] transition-colors active:scale-95 dark:bg-[var(--volc-cyan)]/10 dark:text-[var(--volc-cyan)]"
            >
              <Replace size={16} />
              替换
            </button>
            <button
              onClick={handleReplaceAll}
              className="flex h-10 shrink-0 items-center rounded-lg bg-[var(--volc-blue)] px-3 text-sm font-medium text-white transition-colors active:scale-95 dark:bg-[var(--volc-cyan)] dark:text-black"
            >
              全部
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-[var(--volc-blue)] focus:ring-[var(--volc-blue)] dark:text-[var(--volc-cyan)]"
          />
          区分大小写
        </label>
      </div>
    </div>
  );
}
