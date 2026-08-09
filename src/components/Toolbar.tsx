import {
  Undo2,
  Redo2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Indent,
  Outdent,
  AlignLeft,
  Parentheses,
  Braces,
  Quote,
  Equal,
} from 'lucide-react';
import { EditorView } from '@codemirror/view';
import { indentLess, indentMore, undo, redo } from '@codemirror/commands';

interface ToolbarProps {
  view: EditorView | null;
}

const commonSymbols = ['{', '}', '(', ')', '[', ']', '"', "'", ';', '=', ':', '/', '<', '>'];

export default function Toolbar({ view }: ToolbarProps) {
  const insertText = (text: string) => {
    if (!view) return;
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: from + text.length },
    });
    view.focus();
  };

  const insertTab = () => insertText('  ');

  const moveCursor = (direction: 'left' | 'right' | 'up' | 'down') => {
    if (!view) return;
    const { head } = view.state.selection.main;
    const line = view.state.doc.lineAt(head);
    let anchor = head;
    switch (direction) {
      case 'left':
        anchor = Math.max(0, head - 1);
        break;
      case 'right':
        anchor = Math.min(view.state.doc.length, head + 1);
        break;
      case 'up':
        anchor = line.number > 1 ? view.state.doc.line(line.number - 1).from + Math.min(head - line.from, view.state.doc.line(line.number - 1).length) : head;
        break;
      case 'down':
        anchor = line.number < view.state.doc.lines ? view.state.doc.line(line.number + 1).from + Math.min(head - line.from, view.state.doc.line(line.number + 1).length) : head;
        break;
    }
    view.dispatch({ selection: { anchor } });
    view.focus();
  };

  const handleUndo = () => {
    if (!view) return;
    undo(view);
    view.focus();
  };

  const handleRedo = () => {
    if (!view) return;
    redo(view);
    view.focus();
  };

  const handleIndent = (more: boolean) => {
    if (!view) return;
    if (more) indentMore(view);
    else indentLess(view);
    view.focus();
  };

  const tools = [
    { icon: Undo2, action: handleUndo, label: '撤销' },
    { icon: Redo2, action: handleRedo, label: '重做' },
    { icon: AlignLeft, action: insertTab, label: 'Tab' },
    { icon: Outdent, action: () => handleIndent(false), label: '减少缩进' },
    { icon: Indent, action: () => handleIndent(true), label: '增加缩进' },
    { icon: ArrowLeft, action: () => moveCursor('left'), label: '左移' },
    { icon: ArrowUp, action: () => moveCursor('up'), label: '上移' },
    { icon: ArrowDown, action: () => moveCursor('down'), label: '下移' },
    { icon: ArrowRight, action: () => moveCursor('right'), label: '右移' },
  ];

  return (
    <div className="flex h-auto min-h-[56px] flex-col gap-2 border-t border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] px-2 py-2 dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
      <div className="flex items-center gap-1 overflow-x-auto">
        {tools.map((tool) => (
          <button
            key={tool.label}
            onClick={tool.action}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-600 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]"
            aria-label={tool.label}
          >
            <tool.icon size={18} />
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1 overflow-x-auto">
        {commonSymbols.map((symbol) => {
          const Icon =
            symbol === '{' || symbol === '}'
              ? Braces
              : symbol === '(' || symbol === ')'
              ? Parentheses
              : symbol === '"' || symbol === "'"
              ? Quote
              : symbol === '='
              ? Equal
              : null;
          return (
            <button
              key={symbol}
              onClick={() => insertText(symbol)}
              className="flex h-9 min-w-[36px] shrink-0 items-center justify-center rounded-lg bg-gray-50 px-2 text-sm font-medium text-gray-700 transition-all hover:bg-gray-100 hover:text-[var(--volc-blue)] active:scale-95 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white/10 dark:hover:text-[var(--volc-cyan)]"
            >
              {Icon ? <Icon size={16} /> : symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
}
