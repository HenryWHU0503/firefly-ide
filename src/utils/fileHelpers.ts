export type LanguageType = 'html' | 'css' | 'javascript' | 'typescript' | 'json' | 'markdown' | 'plaintext';

export interface EditorFile {
  id: string;
  name: string;
  content: string;
  language: LanguageType;
  isDirty: boolean;
  createdAt: number;
  updatedAt: number;
}

export function getLanguageFromFilename(filename: string): LanguageType {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js')) return 'javascript';
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown';
  return 'plaintext';
}

export function getLanguageExtension(filename: string): string {
  const match = filename.match(/\.([^.]+)$/);
  return match ? match[1] : '';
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

export function createDefaultFile(id: string): EditorFile {
  return {
    id,
    name: 'index.html',
    content: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mobile IDE</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      padding: 24px;
      background: #f7f8fa;
    }
    h1 {
      color: #1668ff;
    }
  </style>
</head>
<body>
  <h1>Hello Mobile IDE</h1>
  <p>在手机上愉快写代码！</p>
  <script>
    console.log("Hello from Mobile IDE");
  </script>
</body>
</html>`,
    language: 'html',
    isDirty: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function getFileIconClass(language: LanguageType): string {
  switch (language) {
    case 'html':
      return 'text-[#e34c26]';
    case 'css':
      return 'text-[#264de4]';
    case 'javascript':
    case 'typescript':
      return 'text-[#f7df1e]';
    case 'json':
      return 'text-[#a6a6a6]';
    case 'markdown':
      return 'text-[#083fa1]';
    default:
      return 'text-gray-400';
  }
}
