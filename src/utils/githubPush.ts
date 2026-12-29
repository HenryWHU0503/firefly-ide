import { EditorFile } from './fileHelpers';

/**
 * Push the whole project to a GitHub repo as one commit via the Git Data API.
 * Uses the user's own token (fine-grained PAT with Contents: read/write).
 * Files present in the repo but not in the project are left untouched.
 */
export async function pushToGitHub(
  repoFullName: string,
  token: string,
  files: EditorFile[],
  message: string,
  onProgress?: (msg: string) => void,
): Promise<string> {
  const [owner, repo] = repoFullName.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').split('/');
  if (!owner || !repo) throw new Error('仓库格式应为 owner/repo');
  const api = `https://api.github.com/repos/${owner}/${repo}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  const call = async (path: string, init?: RequestInit) => {
    const res = await fetch(`${api}${path}`, { ...init, headers });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`GitHub ${res.status}：${body.message ?? '请求失败'}（检查 token 权限与仓库名）`);
    }
    return res.json();
  };

  onProgress?.('读取仓库信息…');
  const repoInfo = await call('');
  const branch = repoInfo.default_branch as string;
  const ref = await call(`/git/ref/heads/${encodeURIComponent(branch)}`);
  const headSha = ref.object.sha as string;
  const headCommit = await call(`/git/commits/${headSha}`);

  onProgress?.(`上传 ${files.length} 个文件…`);
  const treeItems = [];
  for (const file of files) {
    const isImage = file.content.startsWith('data:image/');
    const blob = await call('/git/blobs', {
      method: 'POST',
      body: JSON.stringify(
        isImage
          ? { content: file.content.split(',')[1] ?? '', encoding: 'base64' }
          : { content: file.content, encoding: 'utf-8' },
      ),
    });
    treeItems.push({ path: file.name, mode: '100644', type: 'blob', sha: blob.sha });
  }

  const tree = await call('/git/trees', {
    method: 'POST',
    body: JSON.stringify({ base_tree: headCommit.tree.sha, tree: treeItems }),
  });
  const commit = await call('/git/commits', {
    method: 'POST',
    body: JSON.stringify({ message, tree: tree.sha, parents: [headSha] }),
  });
  await call(`/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commit.sha }),
  });
  return `https://github.com/${owner}/${repo}/commit/${commit.sha}`;
}
