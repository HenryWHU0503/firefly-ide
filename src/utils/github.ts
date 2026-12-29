import { EditorFile, getLanguageFromFilename, isProbablyTextFile, imageMime } from './fileHelpers';

export interface GitHubTarget {
  owner: string;
  repo: string;
  branch?: string;
  subdir?: string;
}

/** Accept: owner/repo, https://github.com/owner/repo[.git],
 *  https://github.com/owner/repo/tree/<branch>[/<subdir>] */
export function parseGitHubUrl(input: string): GitHubTarget | null {
  const text = input.trim().replace(/\.git$/i, '');
  const urlMatch = text.match(
    /github\.com[/:]([^/\s]+)\/([^/\s]+?)(?:\/tree\/([^/\s]+)(?:\/(.+?))?)?\/?$/i,
  );
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2], branch: urlMatch[3], subdir: urlMatch[4] };
  }
  const short = text.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (short) return { owner: short[1], repo: short[2] };
  return null;
}

const SKIP_DIRS = /(^|\/)(node_modules|\.git|dist|build|out|vendor|__pycache__|\.next|coverage)(\/|$)/;
const MAX_FILES = 200;
const MAX_FILE_BYTES = 512 * 1024;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

export interface ImportResult {
  projectName: string;
  branch: string;
  files: Omit<EditorFile, 'id'>[];
  skipped: number;
}

export async function importGitHubRepo(
  target: GitHubTarget,
  onProgress?: (message: string) => void,
): Promise<ImportResult> {
  const api = `https://api.github.com/repos/${target.owner}/${target.repo}`;
  onProgress?.('正在读取仓库信息…');
  const repoRes = await fetch(api, { headers: { Accept: 'application/vnd.github+json' } });
  if (repoRes.status === 404) throw new Error('仓库不存在，或不是公开仓库（免登录只能导入 public 项目）');
  if (repoRes.status === 403) throw new Error('GitHub API 免登录限流了（每小时 60 次），稍后再试');
  if (!repoRes.ok) throw new Error(`读取仓库失败（HTTP ${repoRes.status}）`);
  const repo = await repoRes.json();
  const branch: string = target.branch ?? repo.default_branch ?? 'main';

  onProgress?.(`正在读取文件树（分支 ${branch}）…`);
  const treeRes = await fetch(`${api}/git/trees/${encodeURIComponent(branch)}?recursive=1`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!treeRes.ok) throw new Error(`读取文件树失败（HTTP ${treeRes.status}），检查分支名是否正确`);
  const tree = await treeRes.json();
  const blobs: { path: string; size?: number }[] = (tree.tree ?? []).filter(
    (n: { type: string }) => n.type === 'blob',
  );

  const prefix = target.subdir ? `${target.subdir.replace(/\/$/, '')}/` : '';
  let skipped = 0;
  let total = 0;
  const wanted = blobs.filter((b) => {
    if (prefix && !b.path.startsWith(prefix)) { skipped++; return false; }
    if (SKIP_DIRS.test(b.path) || (!isProbablyTextFile(b.path) && !imageMime(b.path))) { skipped++; return false; }
    if ((b.size ?? 0) > MAX_FILE_BYTES) { skipped++; return false; }
    total += b.size ?? 0;
    if (total > MAX_TOTAL_BYTES) { skipped++; return false; }
    return true;
  }).slice(0, MAX_FILES);
  if (wanted.length === 0) throw new Error('这个仓库（或目录）里没有可导入的文本文件');

  const now = Date.now();
  const files: Omit<EditorFile, 'id'>[] = [];
  let done = 0;
  const queue = [...wanted];
  async function worker() {
    while (queue.length) {
      const item = queue.shift()!;
      const rawUrl = `https://raw.githubusercontent.com/${target.owner}/${target.repo}/${branch}/${item.path
        .split('/').map(encodeURIComponent).join('/')}`;
      const res = await fetch(rawUrl);
      if (res.ok) {
        const mime = imageMime(item.path);
        let content: string;
        if (mime) {
          const buf = new Uint8Array(await res.arrayBuffer());
          let binary = '';
          for (let i = 0; i < buf.length; i += 8192) {
            binary += String.fromCharCode(...buf.subarray(i, i + 8192));
          }
          content = `data:${mime};base64,${btoa(binary)}`;
        } else {
          content = await res.text();
        }
        const name = prefix ? item.path.slice(prefix.length) : item.path;
        files.push({
          name,
          content,
          language: getLanguageFromFilename(name),
          createdAt: now,
          updatedAt: now,
        });
      } else skipped++;
      done++;
      onProgress?.(`正在下载文件 ${done}/${wanted.length}…`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  files.sort((a, b) => a.name.localeCompare(b.name));
  return { projectName: `${target.owner}/${target.repo}`, branch, files, skipped };
}
