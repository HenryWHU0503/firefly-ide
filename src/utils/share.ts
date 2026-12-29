import { EditorFile, getLanguageFromFilename } from './fileHelpers';

interface SharedProject {
  v: 1;
  name: string;
  entry: string;
  files: { name: string; content: string }[];
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function gzip(text: string): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function gunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

/** Encode the whole project into a shareable preview URL hash. No server needed. */
export async function encodeShareLink(files: EditorFile[], entry: EditorFile): Promise<string> {
  const payload: SharedProject = {
    v: 1,
    name: entry.name,
    entry: entry.name,
    files: files.map((f) => ({ name: f.name, content: f.content })),
  };
  const json = JSON.stringify(payload);
  const gz = await gzip(json);
  const encoded = gz ? `gz.${toBase64Url(gz)}` : `raw.${toBase64Url(new TextEncoder().encode(json))}`;
  return `${location.origin}${location.pathname}#preview=${encoded}`;
}

export async function decodeShareLink(hash: string): Promise<{ entry: EditorFile; files: EditorFile[] } | null> {
  const match = hash.match(/#preview=([A-Za-z0-9._-]+)/);
  if (!match) return null;
  try {
    const [kind, data] = match[1].split('.', 2);
    const bytes = fromBase64Url(data);
    const json = kind === 'gz' ? await gunzip(bytes) : new TextDecoder().decode(bytes);
    const payload = JSON.parse(json) as SharedProject;
    const now = Date.now();
    const files: EditorFile[] = payload.files.map((f, i) => ({
      id: `shared-${i}`,
      name: f.name,
      content: f.content,
      language: getLanguageFromFilename(f.name),
      createdAt: now,
      updatedAt: now,
    }));
    const entry = files.find((f) => f.name === payload.entry) ?? files[0];
    return entry ? { entry, files } : null;
  } catch {
    return null;
  }
}
