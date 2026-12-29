import { useEffect, useMemo, useRef } from 'react';
import { basicSetup } from 'codemirror';
import { EditorState, Compartment, Extension, Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab, indentLess, copyLineDown, deleteLine, moveLineUp, moveLineDown, selectParentSyntax } from '@codemirror/commands';
import { acceptCompletion, completionStatus, startCompletion, hasNextSnippetField, nextSnippetField } from '@codemirror/autocomplete';
import { highlightSelectionMatches } from '@codemirror/search';
import { abbreviationTracker, expandAbbreviation } from '@emmetio/codemirror6-plugin';
import { showMinimap } from '@replit/codemirror-minimap';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { vue } from '@codemirror/lang-vue';
import { warmDarkTheme, warmLightTheme } from '@/utils/editorTheme';
import { fontStack } from '@/utils/fonts';
import { EditorFile, LanguageType, getLanguageFromFilename } from '@/utils/fileHelpers';
import { useAutoComplete } from '@/hooks/useAutoComplete';
import { useLinting } from '@/hooks/useLinting';
import { useThemeStore } from '@/hooks/useThemeStore';
import { editorStateCache } from '@/utils/editorStateCache';

interface CodeEditorProps {
  file: EditorFile;
  onChange: (id: string, value: string) => void;
  onViewReady: (view: EditorView) => void;
  onCursorChange?: (line: number, col: number) => void;
  onFormat?: () => void;
  onRenameRequest?: () => void;
}

const languageExtensions: Record<LanguageType, () => Extension> = {
  html: () => html(),
  css: () => css(),
  javascript: () => javascript({ jsx: true }),
  typescript: () => javascript({ typescript: true, jsx: true }),
  json: () => json(),
  markdown: () => markdown(),
  vue: () => vue(),
  plaintext: () => [],
};

// Per-file EditorState cache lives in utils/editorStateCache: switching tabs
// or toggling preview restores undo history, selection and scroll instead of
// remounting a fresh editor like the old key={file.id} approach did.

export default function CodeEditor({ file, onChange, onViewReady, onCursorChange, onFormat, onRenameRequest }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const currentFileRef = useRef(file.id);
  const language = getLanguageFromFilename(file.name);
  const currentFileLanguageRef = useRef(language);
  currentFileLanguageRef.current = language;
  const compartments = useRef({
    language: new Compartment(),
    theme: new Compartment(),
    settings: new Compartment(),
    minimap: new Compartment(),
  });

  const { isDark, fontSize, tabSize, wordWrap, minimap, fontFamily, fontWeight, ligatures, lineHeight } = useThemeStore();
  const autoComplete = useAutoComplete(language);
  const linting = useLinting(language);

  const callbacks = useRef({ onChange, onCursorChange, onFormat, onRenameRequest });
  callbacks.current = { onChange, onCursorChange, onFormat, onRenameRequest };

  const extensions = useMemo<Extension[]>(
    () => [
      basicSetup,
      highlightSelectionMatches(),
      abbreviationTracker(),
      Prec.highest(keymap.of([
        {
          // JetBrains-style Tab: accept completion first, then Emmet
          // (HTML/CSS only), otherwise indent.
          key: 'Tab',
          run: (view) => {
            if (completionStatus(view.state) === 'active') return acceptCompletion(view);
            if (hasNextSnippetField(view.state)) return nextSnippetField(view);
            const lang = currentFileLanguageRef.current;
            if (lang === 'html' || lang === 'css' || lang === 'vue') return expandAbbreviation(view);
            return indentWithTab.run(view);
          },
          shift: indentLess,
        },
        // JetBrains-flavoured shortcuts
        { key: 'Mod-d', run: copyLineDown, preventDefault: true },
        { key: 'Mod-y', run: deleteLine, preventDefault: true },
        { key: 'Mod-Shift-ArrowUp', run: moveLineUp, preventDefault: true },
        { key: 'Mod-Shift-ArrowDown', run: moveLineDown, preventDefault: true },
        { key: 'Mod-w', run: selectParentSyntax, preventDefault: true },
        { key: 'Ctrl-Space', run: startCompletion, preventDefault: true },
        {
          key: 'Mod-Shift-Enter',
          preventDefault: true,
          run: (view) => {
            const head = view.state.selection.main.head;
            const line = view.state.doc.lineAt(head);
            const text = line.text.trimEnd();
            if (!text || /[;{}]$/.test(text)) return false;
            view.dispatch({
              changes: { from: line.to, insert: ';' },
              selection: { anchor: line.to + 1 },
            });
            return true;
          },
        },
        {
          key: 'Mod-Alt-l',
          preventDefault: true,
          run: () => { callbacks.current.onFormat?.(); return true; },
        },
        {
          key: 'Shift-F6',
          preventDefault: true,
          run: () => { callbacks.current.onRenameRequest?.(); return true; },
        },
        {
          key: 'Mod-g',
          preventDefault: true,
          run: (view) => {
            const input = window.prompt(`跳到第几行？（共 ${view.state.doc.lines} 行）`);
            const n = Number(input);
            if (!input || !Number.isFinite(n)) return true;
            const line = view.state.doc.line(Math.max(1, Math.min(view.state.doc.lines, Math.floor(n))));
            view.dispatch({ selection: { anchor: line.from }, scrollIntoView: true });
            view.focus();
            return true;
          },
        },
      ])),
      compartments.current.minimap.of(
        minimap
          ? showMinimap.compute(['doc'], () => ({ create: () => ({ dom: document.createElement('div') }) }))
          : [],
      ),
      compartments.current.language.of([languageExtensions[language](), ...autoComplete, ...linting]),
      compartments.current.theme.of(isDark ? warmDarkTheme : warmLightTheme),
      compartments.current.settings.of([
        EditorState.tabSize.of(tabSize),
        ...(wordWrap ? [EditorView.lineWrapping] : []),
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          callbacks.current.onChange(currentFileRef.current, update.state.doc.toString());
        }
        if (update.selectionSet || update.docChanged) {
          const head = update.state.selection.main.head;
          const line = update.state.doc.lineAt(head);
          callbacks.current.onCursorChange?.(line.number, head - line.from + 1);
        }
      }),
      EditorView.theme({
        '&': { height: '100%', fontSize: 'var(--editor-font-size, 14px)' },
        '.cm-scroller': {
          fontFamily: 'var(--editor-font-family, ui-monospace, monospace)',
          fontWeight: 'var(--editor-font-weight, 400)',
          lineHeight: 'var(--editor-line-height, 1.6)',
          fontVariantLigatures: 'var(--editor-ligatures, normal)',
        },
        '.cm-content': { padding: '12px 0 40vh' },
      }),
    ],
    // Extensions are (re)applied through compartments below; the initial set
    // only needs to be built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Mount once
  useEffect(() => {
    if (!hostRef.current) return;
    const cached = editorStateCache.get(file.id);
    const state = cached ?? EditorState.create({ doc: file.content, extensions });
    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    currentFileRef.current = file.id;
    onViewReady(view);
    return () => {
      editorStateCache.set(currentFileRef.current, view.state);
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch files: stash current state, restore target state
  useEffect(() => {
    const view = viewRef.current;
    if (!view || currentFileRef.current === file.id) return;
    editorStateCache.set(currentFileRef.current, view.state);
    currentFileRef.current = file.id;
    const cached = editorStateCache.get(file.id);
    if (cached && cached.doc.toString() === file.content) {
      view.setState(cached);
    } else {
      view.setState(EditorState.create({ doc: file.content, extensions }));
    }
    // Language may differ from the cached state's configuration
    view.dispatch({
      effects: compartments.current.language.reconfigure([
        languageExtensions[language](),
        ...autoComplete,
        ...linting,
      ]),
    });
    view.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id]);

  // Language changed via rename
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.language.reconfigure([
        languageExtensions[language](),
        ...autoComplete,
        ...linting,
      ]),
    });
  }, [language, autoComplete, linting]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.theme.reconfigure(isDark ? warmDarkTheme : warmLightTheme),
    });
  }, [isDark]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.minimap.reconfigure(
        minimap
          ? showMinimap.compute(['doc'], () => ({ create: () => ({ dom: document.createElement('div') }) }))
          : [],
      ),
    });
  }, [minimap]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.settings.reconfigure([
        EditorState.tabSize.of(tabSize),
        ...(wordWrap ? [EditorView.lineWrapping] : []),
      ]),
    });
  }, [tabSize, wordWrap]);

  return (
    <div
      ref={hostRef}
      className="h-full w-full overflow-hidden bg-[var(--volc-surface-light)] dark:bg-[var(--volc-surface-dark)]"
      style={{
        '--editor-font-size': `${fontSize}px`,
        '--editor-font-family': fontStack(fontFamily),
        '--editor-font-weight': fontWeight,
        '--editor-line-height': lineHeight,
        '--editor-ligatures': ligatures ? 'normal' : 'none',
      } as React.CSSProperties}
    />
  );
}
