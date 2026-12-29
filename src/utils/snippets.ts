import { Completion, snippet } from '@codemirror/autocomplete';

export interface CodeSnippet {
  label: string;
  detail?: string;
  insert: string;
  from?: number;
}

export const jsSnippets: readonly CodeSnippet[] = [
  { label: 'console.log', detail: '输出日志', insert: 'console.log("$1")' },
  { label: 'function', detail: '函数声明', insert: 'function ${1:name}(${2:args}) {\n  ${0}\n}' },
  { label: 'arrow', detail: '箭头函数', insert: 'const ${1:name} = (${2:args}) => {\n  ${0}\n}' },
  { label: 'if', detail: 'if 语句', insert: 'if (${1:condition}) {\n  $2\n}' },
  { label: 'for', detail: 'for 循环', insert: 'for (let ${1:i} = 0; ${1:i} < ${2:length}; ${1:i}++) {\n  ${0}\n}' },
  { label: 'forEach', detail: 'forEach 循环', insert: '${1:array}.forEach((${2:item}) => {\n  ${0}\n})' },
  { label: 'try', detail: 'try/catch', insert: 'try {\n  $1\n} catch (error) {\n  $2\n}' },
  { label: 'setTimeout', detail: '定时器', insert: 'setTimeout(() => {\n  $2\n}, ${1:1000})' },
  { label: 'addEventListener', detail: '事件监听', insert: '${1:element}.addEventListener("${2:click}", (${3:event}) => {\n  $4\n})' },
  { label: 'querySelector', detail: 'DOM 选择', insert: 'document.querySelector("$1")' },
  { label: 'async', detail: '异步函数', insert: 'async function ${1:name}(${2:args}) {\n  ${0}\n}' },
  { label: 'fetch', detail: '网络请求', insert: 'fetch("$1")\n  .then(res => res.json())\n  .then(data => {\n    $2\n  })' },
];

export const htmlSnippets: readonly CodeSnippet[] = [
  { label: 'div', detail: 'div 标签', insert: '<div>$1</div>' },
  { label: 'span', detail: 'span 标签', insert: '<span>$1</span>' },
  { label: 'p', detail: '段落', insert: '<p>$1</p>' },
  { label: 'a', detail: '链接', insert: '<a href="$1">$2</a>' },
  { label: 'img', detail: '图片', insert: '<img src="$1" alt="$2" />' },
  { label: 'button', detail: '按钮', insert: '<button type="$1">$2</button>' },
  { label: 'input', detail: '输入框', insert: '<input type="$1" />' },
  { label: 'ul', detail: '无序列表', insert: '<ul>\n  <li>$1</li>\n</ul>' },
  { label: 'ol', detail: '有序列表', insert: '<ol>\n  <li>$1</li>\n</ol>' },
  { label: 'script', detail: '脚本', insert: '<script>\n  $1\n</script>' },
  { label: 'style', detail: '样式', insert: '<style>\n  $1\n</style>' },
  { label: 'template', detail: 'HTML 模板', insert: '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>$1</title>\n</head>\n<body>\n  $2\n</body>\n</html>' },
];

export const cssSnippets: readonly CodeSnippet[] = [
  { label: 'flex', detail: 'Flex 布局', insert: 'display: flex;\njustify-content: center;\nalign-items: center;' },
  { label: 'grid', detail: 'Grid 布局', insert: 'display: grid;\ngrid-template-columns: repeat($1, 1fr);' },
  { label: 'media', detail: '媒体查询', insert: '@media (max-width: $1px) {\n  $2\n}' },
  { label: 'absolute', detail: '绝对定位', insert: 'position: absolute;\ntop: $1;\nleft: $2;' },
  { label: 'transition', detail: '过渡动画', insert: 'transition: ${1:all} ${2:0.3s} ${3:ease};' },
];

export const selfClosingTags = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

export function snippetsToCompletions(snippets: readonly CodeSnippet[]): Completion[] {
  return snippets.map((s) => ({
    label: s.label,
    detail: s.detail,
    type: 'snippet',
    // snippet() interprets $1 / ${1:name} as tab stops instead of literal text
    apply: snippet(s.insert),
    boost: 50,
  }));
}
