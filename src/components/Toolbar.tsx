import {
  Undo2, Redo2, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  Indent, Outdent, MessageSquareCode, Copy, Trash2, Wand2,
} from 'lucide-react';
import { EditorView } from '@codemirror/view';
import { indentLess, indentMore, undo, redo, toggleComment, copyLineDown, deleteLine } from '@codemirror/commands';

interface ToolbarProps {
  view: EditorView | null;
  onFormat: () => void;
}

const SYMBOLS = ['{','}','(',')','[',']','"','\'','`',';',':','=', '<','>','/','\\','|','&','!','?','$','#','@','_','-','+','*','%','~','^','.'];
const PAIRS: Record<string, string> = { '{': '}', '(': ')', '[': ']', '"': '"', "'": "'", '`': '`', '<': '>' };

export default function Toolbar({ view, onFormat }: ToolbarProps) {
  const run = (fn: (v: EditorView) => void) => () => {
    if (!view) return;
    fn(view);
    view.focus();
  };

  /** Insert a symbol; wrap the selection when it's a pair character. */
  const insertSymbol = (symbol: string) => () => {
    if (!view) return;
    const { from, to } = view.state.selection.main;
    const closing = PAIRS[symbol];
    if (closing && from !== to) {
      const selected = view.state.doc.sliceString(from, to);
      view.dispatch({
        changes: { from, to, insert: `${symbol}${selected}${closing}` },
        selection: { anchor: from + 1, head: to + 1 },
      });
    } else if (closing && symbol !== closing) {
      view.dispatch({
        changes: { from, to, insert: `${symbol}${closing}` },
        selection: { anchor: from + 1 },
      });
    } else {
      view.dispatch({
        changes: { from, to, insert: symbol },
        selection: { anchor: from + symbol.length },
      });
    }
    view.focus();
  };

  const insertTab = run((v) => {
    const { from, to } = v.state.selection.main;
    v.dispatch({ changes: { from, to, insert: '  ' }, selection: { anchor: from + 2 } });
  });

  const moveCursor = (direction: 'left' | 'right' | 'up' | 'down') => run((v) => {
    const { head } = v.state.selection.main;
    const line = v.state.doc.lineAt(head);
    const col = head - line.from;
    let anchor = head;
    if (direction === 'left') anchor = Math.max(0, head - 1);
    if (direction === 'right') anchor = Math.min(v.state.doc.length, head + 1);
    if (direction === 'up' && line.number > 1) {
      const prev = v.state.doc.line(line.number - 1);
      anchor = prev.from + Math.min(col, prev.length);
    }
    if (direction === 'down' && line.number < v.state.doc.lines) {
      const next = v.state.doc.line(line.number + 1);
      anchor = next.from + Math.min(col, next.length);
    }
    v.dispatch({ selection: { anchor }, scrollIntoView: true });
  });

  const actions = [
    { icon: Undo2, action: run((v) => undo(v)), label: '撤销' },
    { icon: Redo2, action: run((v) => redo(v)), label: '重做' },
    { icon: Outdent, action: run((v) => indentLess(v)), label: '减少缩进' },
    { icon: Indent, action: run((v) => indentMore(v)), label: '增加缩进' },
    { icon: MessageSquareCode, action: run((v) => toggleComment(v)), label: '注释' },
    { icon: Copy, action: run((v) => copyLineDown(v)), label: '复制行' },
    { icon: Trash2, action: run((v) => deleteLine(v)), label: '删除行' },
    { icon: Wand2, action: onFormat, label: '格式化' },
    { icon: ArrowLeft, action: moveCursor('left'), label: '左移' },
    { icon: ArrowUp, action: moveCursor('up'), label: '上移' },
    { icon: ArrowDown, action: moveCursor('down'), label: '下移' },
    { icon: ArrowRight, action: moveCursor('right'), label: '右移' },
  ];

  const btn =
    'flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-stone-100 hover:text-[var(--volc-blue)] active:bg-stone-200 dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-[var(--volc-cyan)]';

  return (
    <div className="shrink-0 border-t border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] pb-[env(safe-area-inset-bottom)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
      <div className="flex items-center gap-0.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button onClick={insertTab} className={`${btn} text-xs font-semibold`} aria-label="插入缩进">
          Tab
        </button>
        {actions.map((tool) => (
          <button key={tool.label} onClick={tool.action} className={btn} aria-label={tool.label} title={tool.label}>
            <tool.icon size={19} />
          </button>
        ))}
      </div>
      <div className="flex items-center gap-0.5 overflow-x-auto border-t border-[var(--volc-border-light)] px-1 py-1 [scrollbar-width:none] dark:border-[var(--volc-border-dark)] [&::-webkit-scrollbar]:hidden">
        {SYMBOLS.map((symbol) => (
          <button
            key={symbol}
            onClick={insertSymbol(symbol)}
            className="flex h-11 min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[var(--volc-border-light)] bg-white font-mono text-base text-[#26251e] transition-colors hover:border-[#cfcdc4] hover:text-[var(--volc-blue)] active:bg-[#efeee8] dark:border-[var(--volc-border-dark)] dark:bg-white/5 dark:text-[#eceade] dark:hover:bg-white/10 dark:hover:text-[var(--volc-cyan)]"
            aria-label={`插入 ${symbol}`}
          >
            {symbol}
          </button>
        ))}
      </div>
    </div>
  );
}
