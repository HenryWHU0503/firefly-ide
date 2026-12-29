import type { Diagnostic } from '@codemirror/lint';
import { EditorFile, LanguageType, getLanguageFromFilename } from './fileHelpers';

export interface FileDiagnostic {
  fileId: string;
  fileName: string;
  line: number;
  message: string;
  severity: 'error' | 'warning';
  from: number;
}

const VOID_ELEMENTS = new Set([
  'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr',
]);
// Elements whose closing tag HTML allows omitting
const OPTIONAL_CLOSE = new Set([
  'html','head','body','p','li','dt','dd','tr','td','th','thead','tbody','option','optgroup',
]);

function blankOut(text: string, pattern: RegExp): string {
  return text.replace(pattern, (m) => m.replace(/[^\n]/g, ' '));
}

function lintHtml(content: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  // Blank out comments and script/style bodies so their contents
  // (strings containing "<div>" etc.) don't produce false positives.
  let cleaned = blankOut(content, /<!--[\s\S]*?-->/g);
  cleaned = blankOut(cleaned, /(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi);
  cleaned = blankOut(cleaned, /(<style\b[^>]*>)[\s\S]*?(<\/style>)/gi);
  // Re-add the script/style tags themselves for pairing
  cleaned = cleaned.replace(/(<script\b[^>]*>)\s*(<\/script>)/gi, '$1$2')
                   .replace(/(<style\b[^>]*>)\s*(<\/style>)/gi, '$1$2');

  const stack: { tag: string; from: number; to: number }[] = [];
  // Quote-aware tag matcher: ">" inside attribute values doesn't end the tag
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(cleaned)) !== null) {
    const [fullTag, rawTag, , selfCloseSlash] = match;
    const tag = rawTag.toLowerCase();
    const from = match.index;
    const to = from + fullTag.length;
    if (selfCloseSlash || VOID_ELEMENTS.has(tag)) continue;

    if (fullTag.startsWith('</')) {
      // Pop through optional-close elements silently
      while (stack.length && stack[stack.length - 1].tag !== tag && OPTIONAL_CLOSE.has(stack[stack.length - 1].tag)) {
        stack.pop();
      }
      const last = stack[stack.length - 1];
      if (!last) {
        diagnostics.push({ from, to, severity: 'error', message: `没有与之匹配的 <${tag}> 开始标签` });
      } else if (last.tag !== tag) {
        diagnostics.push({
          from, to, severity: 'error',
          message: `标签不匹配: 期望 </${last.tag}>，但找到 </${tag}>`,
        });
      } else {
        stack.pop();
      }
    } else {
      // <li> implicitly closes a previous <li>, same for <p> etc.
      if (OPTIONAL_CLOSE.has(tag) && stack[stack.length - 1]?.tag === tag) stack.pop();
      stack.push({ tag, from, to });
    }
  }
  for (const item of stack) {
    if (OPTIONAL_CLOSE.has(item.tag)) continue;
    diagnostics.push({
      from: item.from, to: item.to, severity: 'error',
      message: `<${item.tag}> 标签未闭合`,
    });
  }
  return diagnostics;
}

function lintJavaScript(content: string): Diagnostic[] {
  // Module syntax / JSX can't be checked with new Function; skip rather than false-positive
  if (/^\s*(import|export)\s/m.test(content) || /<[A-Z][\w.]*[\s/>]/.test(content)) return [];
  try {
    new Function(content);
    return [];
  } catch (error) {
    const message = error instanceof Error ? error.message : '语法错误';
    return [{ from: 0, to: Math.min(content.length, 1), severity: 'error', message: `JS 语法错误: ${message}` }];
  }
}

function lintCss(content: string): Diagnostic[] {
  const cleaned = blankOut(blankOut(content, /\/\*[\s\S]*?\*\//g), /"[^"\n]*"|'[^'\n]*'/g);
  const open = (cleaned.match(/\{/g) ?? []).length;
  const close = (cleaned.match(/\}/g) ?? []).length;
  if (open === close) return [];
  return [{
    from: Math.max(0, content.length - 1),
    to: content.length,
    severity: 'warning',
    message: `大括号不匹配: 有 ${open} 个 '{' 和 ${close} 个 '}'`,
  }];
}

function lintJson(content: string): Diagnostic[] {
  try {
    JSON.parse(content);
    return [];
  } catch (error) {
    const message = error instanceof Error ? error.message : 'JSON 格式错误';
    const posMatch = message.match(/position (\d+)/i);
    const pos = posMatch ? Math.min(parseInt(posMatch[1], 10), content.length) : 0;
    return [{ from: pos, to: Math.min(pos + 1, content.length), severity: 'error', message: `JSON 错误: ${message}` }];
  }
}


export function lintContent(language: LanguageType, content: string): Diagnostic[] {
  if (!content.trim()) return [];
  switch (language) {
    case 'html': return lintHtml(content);
    case 'javascript': return lintJavaScript(content);
    case 'css': return lintCss(content);
    case 'json': return lintJson(content);
    default: return [];
  }
}

export function computeAllDiagnostics(files: EditorFile[]): FileDiagnostic[] {
  const out: FileDiagnostic[] = [];
  for (const file of files) {
    for (const d of lintContent(getLanguageFromFilename(file.name), file.content)) {
      const line = file.content.slice(0, d.from).split('\n').length;
      out.push({
        fileId: file.id,
        fileName: file.name,
        line,
        message: d.message,
        severity: d.severity === 'warning' ? 'warning' : 'error',
        from: d.from,
      });
    }
  }
  return out;
}
