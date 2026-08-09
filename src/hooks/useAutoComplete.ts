import { useMemo } from 'react';
import { autocompletion, CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { LanguageType } from '@/utils/fileHelpers';
import { cssSnippets, htmlSnippets, jsSnippets, selfClosingTags, snippetsToCompletions } from '@/utils/snippets';

function getLanguageSnippets(language: LanguageType) {
  switch (language) {
    case 'html':
      return htmlSnippets;
    case 'css':
      return cssSnippets;
    case 'javascript':
    case 'typescript':
      return jsSnippets;
    default:
      return [];
  }
}

function createSnippetCompletionSource(language: LanguageType) {
  return (context: CompletionContext): CompletionResult | null => {
    const snippets = getLanguageSnippets(language);
    if (snippets.length === 0) return null;

    const word = context.matchBefore(/[a-zA-Z0-9_.]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;

    const from = word.from;
    return {
      from,
      options: snippetsToCompletions(snippets, from),
      validFor: /^[a-zA-Z0-9_.]*$/,
    };
  };
}

function detectRepetition(state: EditorState, pos: number): { label: string; insert: string } | null {
  const line = state.doc.lineAt(pos);
  const textBefore = line.text.slice(0, pos - line.from);
  const textAfter = line.text.slice(pos - line.from);

  // Detect two consecutive identical HTML blocks and offer a third
  const htmlBlockMatch = textBefore.match(/(\s*)(<([a-zA-Z][a-zA-Z0-9]*)[^>]*>[\s\S]*?<\/\3>)[\s\S]*?\1<\3[^>]*>[\s\S]*?<\/\3>\s*$/);
  if (htmlBlockMatch) {
    const indent = htmlBlockMatch[1];
    const tagName = htmlBlockMatch[3];
    const fullBlock = htmlBlockMatch[2];
    const simplified = fullBlock.replace(/>[\s\S]*?<\//, `></`);
    return {
      label: `补齐第三个 <${tagName}>`,
      insert: `${indent}${simplified}`,
    };
  }

  // Detect two consecutive similar lines and offer a third
  const lines: string[] = [];
  for (let i = Math.max(1, line.number - 4); i <= line.number; i++) {
    lines.push(state.doc.line(i).text);
  }
  if (lines.length >= 3) {
    const last = lines[lines.length - 2];
    const prev = lines[lines.length - 3];
    if (last.trim() && last.trim() === prev.trim()) {
      const indentMatch = last.match(/^(\s*)/);
      return {
        label: '补齐下一行',
        insert: `${indentMatch ? indentMatch[1] : ''}${last.trim()}`,
      };
    }
  }

  return null;
}

function createRepetitionCompletionSource(language: LanguageType) {
  if (language !== 'html') return () => null;
  return (context: CompletionContext): CompletionResult | null => {
    const repetition = detectRepetition(context.state, context.pos);
    if (!repetition) return null;
    return {
      from: context.pos,
      options: [
        {
          label: repetition.label,
          type: 'property',
          apply: repetition.insert,
          boost: 100,
        },
      ],
      validFor: /^$/,
    };
  };
}

function htmlTagCloserSource(context: CompletionContext): CompletionResult | null {
  const pos = context.pos;
  const line = context.state.doc.lineAt(pos);
  const before = line.text.slice(0, pos - line.from);

  // Match opening tag like <div>, <section class="x">
  const match = before.match(/<([a-zA-Z][a-zA-Z0-9]*)(?:[^>]*?[^\/])?>$/);
  if (!match) return null;

  const tagName = match[1];
  if (selfClosingTags.has(tagName.toLowerCase())) return null;

  const insert = `</${tagName}>`;
  const from = pos;
  return {
    from,
    options: [
      {
        label: `闭合 ${tagName}`,
        type: 'property',
        apply: insert,
        boost: 200,
      },
    ],
    validFor: /^$/,
  };
}

export function useAutoComplete(language: LanguageType) {
  return useMemo(() => {
    const snippetSource = createSnippetCompletionSource(language);
    const repetitionSource = createRepetitionCompletionSource(language);
    const override = [snippetSource, repetitionSource];

    if (language === 'html') {
      override.push(htmlTagCloserSource);
    }

    return [
      autocompletion({
        override,
        defaultKeymap: true,
        maxRenderedOptions: 10,
        optionClass: () => 'px-3 py-2 text-sm',
      }),
    ];
  }, [language]);
}
