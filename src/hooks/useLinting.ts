import { useMemo } from 'react';
import { linter, Diagnostic } from '@codemirror/lint';
import { LanguageType } from '@/utils/fileHelpers';

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

function lintHtml(content: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const lines = content.split('\n');
  const stack: { tag: string; line: number; from: number; to: number }[] = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    let offset = 0;
    const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*?\/?>/g;
    let match: RegExpExecArray | null;

    while ((match = tagRegex.exec(line)) !== null) {
      const fullTag = match[0];
      const tagName = match[1].toLowerCase();
      const isClosing = fullTag.startsWith('</');
      const isSelfClosing = fullTag.endsWith('/>') || VOID_ELEMENTS.has(tagName);
      const from = offset + match.index;
      const to = from + fullTag.length;

      if (isSelfClosing) continue;

      if (isClosing) {
        if (stack.length === 0) {
          diagnostics.push({
            from: lineIndex === 0 ? from : lines.slice(0, lineIndex).join('\n').length + 1 + from,
            to: lineIndex === 0 ? to : lines.slice(0, lineIndex).join('\n').length + 1 + to,
            severity: 'error',
            message: `没有与之匹配的 <${tagName}> 开始标签`,
          });
        } else {
          const last = stack.pop();
          if (last && last.tag !== tagName) {
            diagnostics.push({
              from: lineIndex === 0 ? from : lines.slice(0, lineIndex).join('\n').length + 1 + from,
              to: lineIndex === 0 ? to : lines.slice(0, lineIndex).join('\n').length + 1 + to,
              severity: 'error',
              message: `标签不匹配: 期望 </${last.tag}>，但找到 </${tagName}>`,
            });
            stack.push(last);
          }
        }
      } else {
        stack.push({ tag: tagName, line: lineIndex, from, to });
      }
    }
  }

  while (stack.length > 0) {
    const item = stack.pop()!;
    const lineOffset = item.line === 0 ? 0 : lines.slice(0, item.line).join('\n').length + 1;
    diagnostics.push({
      from: lineOffset + item.from,
      to: lineOffset + item.to,
      severity: 'error',
      message: `<${item.tag}> 标签未闭合`,
    });
  }

  return diagnostics;
}

function lintJavaScript(content: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  try {
    // eslint-disable-next-line no-new-func
    new Function(content);
  } catch (error) {
    const message = error instanceof Error ? error.message : '语法错误';
    const lineMatch = message.match(/line (\d+)/i);
    const line = lineMatch ? parseInt(lineMatch[1], 10) - 1 : 0;
    const lines = content.split('\n');
    const lineOffset = line === 0 ? 0 : lines.slice(0, line).join('\n').length + 1;
    const lineText = lines[line] || '';
    diagnostics.push({
      from: lineOffset,
      to: lineOffset + lineText.length,
      severity: 'error',
      message,
    });
  }
  return diagnostics;
}

function lintCss(content: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const openCount = (content.match(/\{/g) || []).length;
  const closeCount = (content.match(/\}/g) || []).length;

  if (openCount !== closeCount) {
    const lines = content.split('\n');
    const lastLineIndex = Math.max(0, lines.length - 1);
    const lineOffset = lastLineIndex === 0 ? 0 : lines.slice(0, lastLineIndex).join('\n').length + 1;
    diagnostics.push({
      from: lineOffset,
      to: lineOffset + lines[lastLineIndex].length,
      severity: 'warning',
      message: `大括号不匹配: 有 ${openCount} 个 '{' 和 ${closeCount} 个 '}'`,
    });
  }

  return diagnostics;
}

function createLinter(language: LanguageType) {
  return linter((view) => {
    const content = view.state.doc.toString();
    if (!content.trim()) return [];

    switch (language) {
      case 'html':
        return lintHtml(content);
      case 'javascript':
        return lintJavaScript(content);
      case 'css':
        return lintCss(content);
      default:
        return [];
    }
  });
}

export function useLinting(language: LanguageType) {
  return useMemo(() => [createLinter(language)], [language]);
}
