import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView } from '@codemirror/view';
import { LanguageType } from '@/utils/fileHelpers';
import { useAutoComplete } from '@/hooks/useAutoComplete';
import { useLinting } from '@/hooks/useLinting';
import { useThemeStore } from '@/hooks/useThemeStore';

interface CodeEditorProps {
  value: string;
  language: LanguageType;
  onChange: (value: string) => void;
  fontSize?: number;
  onViewReady?: (view: EditorView) => void;
}

const languageExtensions: Record<LanguageType, () => ReturnType<typeof html>> = {
  html: () => html(),
  css: () => css(),
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  json: () => javascript(),
  markdown: () => html(),
  plaintext: () => html(),
};

export default function CodeEditor({ value, language, onChange, fontSize = 14, onViewReady }: CodeEditorProps) {
  const { isDark } = useThemeStore();
  const autoCompleteExtensions = useAutoComplete(language);
  const lintingExtensions = useLinting(language);

  const extensions = useMemo(() => {
    const fontTheme = EditorView.theme({
      '&': { fontSize: 'var(--editor-font-size, 14px) !important' },
      '.cm-content': {
        fontSize: 'var(--editor-font-size, 14px) !important',
        fontFamily: "'Maple Mono CN', 'Maple Mono', 'Fira Code', 'Consolas', monospace !important",
      },
      '.cm-gutter': {
        fontSize: 'var(--editor-font-size, 14px) !important',
        fontFamily: "'Maple Mono CN', 'Maple Mono', 'Fira Code', 'Consolas', monospace !important",
      },
      '.cm-line': {
        fontFamily: "'Maple Mono CN', 'Maple Mono', 'Fira Code', 'Consolas', monospace !important",
      },
    });
    return [languageExtensions[language](), fontTheme, ...autoCompleteExtensions, ...lintingExtensions];
  }, [language, autoCompleteExtensions, lintingExtensions]);

  const handleCreateEditor = (view: EditorView) => {
    if (onViewReady) {
      onViewReady(view);
    }
  };

  return (
    <div
      className="h-full w-full overflow-hidden rounded-lg border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]"
      style={{ '--editor-font-size': `${fontSize}px` } as React.CSSProperties}
    >
      <CodeMirror
        value={value}
        height="100%"
        theme={isDark ? oneDark : 'light'}
        extensions={extensions}
        onChange={onChange}
        onCreateEditor={handleCreateEditor}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          highlightActiveLine: true,
          foldGutter: false,
          dropCursor: true,
          allowMultipleSelections: true,
          indentOnInput: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: false,
          searchKeymap: false,
          lintKeymap: false,
        }}
        className="h-full"
      />
    </div>
  );
}
