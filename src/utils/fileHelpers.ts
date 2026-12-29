export type LanguageType =
  | 'html' | 'css' | 'javascript' | 'typescript' | 'json' | 'markdown' | 'vue' | 'plaintext';

export interface EditorFile {
  id: string;
  /** Project-relative path, e.g. "index.html" or "src/app.js" */
  name: string;
  content: string;
  language: LanguageType;
  createdAt: number;
  updatedAt: number;
}

export function getLanguageFromFilename(filename: string): LanguageType {
  const lower = filename.toLowerCase();
  if (/\.vue$/.test(lower)) return 'vue';
  if (/\.(html?|xhtml|svelte)$/.test(lower)) return 'html';
  if (/\.(css|scss|less)$/.test(lower)) return 'css';
  if (/\.(m?js|cjs|jsx)$/.test(lower)) return 'javascript';
  if (/\.(ts|tsx|mts|cts)$/.test(lower)) return 'typescript';
  if (/\.(json|jsonc)$/.test(lower)) return 'json';
  if (/\.(md|markdown)$/.test(lower)) return 'markdown';
  return 'plaintext';
}

export const TEXT_EXTENSIONS = new Set([
  'html','htm','css','scss','less','js','mjs','cjs','jsx','ts','tsx','mts','cts',
  'json','jsonc','md','markdown','txt','xml','svg','yml','yaml','toml','ini','cfg',
  'env','gitignore','sh','py','java','c','h','cpp','hpp','cs','go','rs','php','rb',
  'vue','svelte','sql','csv','lock',
]);

export const IMAGE_MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif',
};

export function imageMime(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return IMAGE_MIME[ext] ?? null;
}

export function isImageFile(file: { name: string; content: string }): boolean {
  return file.content.startsWith('data:image/');
}

export function isProbablyTextFile(path: string): boolean {
  const base = path.split('/').pop() ?? '';
  if (['Dockerfile','Makefile','LICENSE','README'].includes(base)) return true;
  const ext = base.includes('.') ? base.split('.').pop()!.toLowerCase() : '';
  return TEXT_EXTENSIONS.has(ext);
}

export function basename(path: string): string {
  return path.split('/').pop() ?? path;
}

export function dirname(path: string): string {
  const i = path.lastIndexOf('/');
  return i === -1 ? '' : path.slice(0, i);
}

/** Normalize a project-relative path; returns null if it escapes the project. */
export function normalizePath(path: string): string | null {
  const parts: string[] = [];
  for (const part of path.replace(/\\/g, '/').split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join('/');
}

/** Resolve `ref` (as written in HTML) relative to the file that references it. */
export function resolveRef(fromFile: string, ref: string): string | null {
  const clean = ref.split(/[?#]/)[0].trim();
  if (!clean || /^(https?:)?\/\//i.test(clean) || /^(data|blob|mailto|tel|javascript):/i.test(clean)) return null;
  if (clean.startsWith('/')) return normalizePath(clean.slice(1));
  const dir = dirname(fromFile);
  return normalizePath(dir ? `${dir}/${clean}` : clean);
}

export function validateFilename(name: string, existing: string[], selfId?: string, files?: EditorFile[]): string | null {
  const trimmed = name.trim();
  if (!trimmed) return '文件名不能为空';
  if (/[\\:*?"<>|]/.test(trimmed)) return '文件名不能包含 \\ : * ? " < > |';
  const normalized = normalizePath(trimmed);
  if (!normalized) return '路径不合法';
  const dup = files
    ? files.some((f) => f.id !== selfId && f.name.toLowerCase() === normalized.toLowerCase())
    : existing.some((n) => n.toLowerCase() === normalized.toLowerCase());
  if (dup) return `已存在同名文件 ${normalized}`;
  return null;
}

export function generateUniqueFilename(existing: string[], base = 'untitled', ext = '.html'): string {
  let index = 1;
  let candidate = `${base}${ext}`;
  while (existing.includes(candidate)) {
    candidate = `${base}-${index}${ext}`;
    index++;
  }
  return candidate;
}

export function templateFor(name: string): string {
  const lang = getLanguageFromFilename(name);
  switch (lang) {
    case 'html':
      return `<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${basename(name).replace(/\.html?$/i, '')}</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Hello, 萤火！</h1>\n  <p>手机里的一点光，随身写代码。</p>\n  <script src="script.js"></script>\n</body>\n</html>\n`;
    case 'css':
      return `body {\n  font-family: system-ui, sans-serif;\n  margin: 0;\n  padding: 24px;\n}\n`;
    case 'javascript':
    case 'typescript':
      return `console.log("Hello from 萤火 Firefly");\n`;
    case 'json':
      return `{\n  "name": "mobile-ide-project"\n}\n`;
    case 'markdown':
      return `# ${basename(name).replace(/\.md$/i, '')}\n\n`;
    default:
      return '';
  }
}

export function createDefaultProject(makeId: () => string): EditorFile[] {
  const now = Date.now();
  const mk = (name: string, content: string): EditorFile => ({
    id: makeId(), name, content, language: getLanguageFromFilename(name),
    createdAt: now, updatedAt: now,
  });
  return [
    mk('index.html', `<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>萤火</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Hello, 萤火！</h1>\n  <p>手机里的一点光，随身写代码。改一改 style.css 或 script.js，再点运行预览。</p>\n  <button id="btn">点我</button>\n  <script src="script.js"></script>\n</body>\n</html>\n`),
    mk('style.css', `body {\n  font-family: system-ui, sans-serif;\n  padding: 24px;\n  background: #f7f8fa;\n}\nh1 { color: #1668ff; }\nbutton {\n  padding: 10px 20px;\n  border: 0;\n  border-radius: 10px;\n  background: #1668ff;\n  color: #fff;\n  font-size: 16px;\n}\n`),
    mk('script.js', `console.log("Hello from 萤火 Firefly");\ndocument.getElementById("btn").addEventListener("click", () => {\n  alert("你好，萤火！");\n});\n`),
  ];
}

export function getFileIconClass(language: LanguageType): string {
  switch (language) {
    case 'html': return 'text-[#e34c26]';
    case 'css': return 'text-[#264de4]';
    case 'javascript': return 'text-[#b7a100] dark:text-[#f7df1e]';
    case 'typescript': return 'text-[#3178c6]';
    case 'json': return 'text-[#8a8a8a]';
    case 'markdown': return 'text-[#083fa1] dark:text-[#6cb6ff]';
    default: return 'text-gray-400';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
