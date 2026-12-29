import { useMemo } from 'react';
import {
  autocompletion,
  CompletionContext,
  CompletionResult,
  CompletionSource,
} from '@codemirror/autocomplete';
import { EditorState, Extension } from '@codemirror/state';
import { LanguageType } from '@/utils/fileHelpers';
import { cssSnippets, htmlSnippets, jsSnippets, selfClosingTags, snippetsToCompletions } from '@/utils/snippets';

function getLanguageSnippets(language: LanguageType) {
  switch (language) {
    case 'html':
    case 'vue': return htmlSnippets;
    case 'css': return cssSnippets;
    case 'javascript':
    case 'typescript': return jsSnippets;
    default: return [];
  }
}

function snippetSource(language: LanguageType): CompletionSource {
  return (context: CompletionContext): CompletionResult | null => {
    const snippets = getLanguageSnippets(language);
    if (snippets.length === 0) return null;
    const word = context.matchBefore(/[a-zA-Z0-9_.]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    return {
      from: word.from,
      options: snippetsToCompletions(snippets),
      validFor: /^[a-zA-Z0-9_.]*$/,
    };
  };
}

/** After typing `<div>`, offer to insert the closing tag. */
function htmlTagCloserSource(context: CompletionContext): CompletionResult | null {
  const pos = context.pos;
  const line = context.state.doc.lineAt(pos);
  const before = line.text.slice(0, pos - line.from);
  const match = before.match(/<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^>]*)?>$/);
  if (!match) return null;
  const tagName = match[1];
  if (selfClosingTags.has(tagName.toLowerCase())) return null;
  if (before.endsWith('/>')) return null;
  return {
    from: pos,
    options: [{ label: `闭合 </${tagName}>`, type: 'property', apply: `</${tagName}>`, boost: 200 }],
    validFor: /^$/,
  };
}

/** Two identical consecutive lines -> offer a third (handy for list items). */
function repetitionSource(context: CompletionContext): CompletionResult | null {
  const { state, pos } = context;
  const line = state.doc.lineAt(pos);
  if (line.number < 3 || pos !== line.to) return null;
  const last = state.doc.line(line.number - 1).text;
  const prev = state.doc.line(line.number - 2).text;
  if (!last.trim() || last.trim() !== prev.trim()) return null;
  if (line.text.trim()) return null;
  return {
    from: pos,
    options: [{ label: '补齐下一行', type: 'property', apply: last, boost: 100 }],
    validFor: /^$/,
  };
}

export function useAutoComplete(language: LanguageType): Extension[] {
  return useMemo(() => {
    const sources: CompletionSource[] = [snippetSource(language), repetitionSource];
    if (language === 'html') sources.push(htmlTagCloserSource);
    return [
      autocompletion({ defaultKeymap: true, maxRenderedOptions: 12 }),
      // Register as *additional* language data so the built-in HTML/CSS/JS
      // completions (tags, attributes, properties) keep working alongside ours.
      EditorState.languageData.of(() => sources.map((autocomplete) => ({ autocomplete }))),
    ];
  }, [language]);
}
