import { EditorFile } from './fileHelpers';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSingleFile(file: EditorFile) {
  downloadBlob(new Blob([file.content], { type: 'text/plain;charset=utf-8' }), file.name.split('/').pop() ?? file.name);
}

/** Zip preserving folder structure — unzip onto any static host to deploy. */
export async function exportProjectZip(files: EditorFile[], projectName = 'mobile-ide-project') {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const seen = new Set<string>();
  for (const file of files) {
    let name = file.name;
    let n = 1;
    while (seen.has(name.toLowerCase())) {
      const dot = file.name.lastIndexOf('.');
      name = dot > 0 ? `${file.name.slice(0, dot)}-${n}${file.name.slice(dot)}` : `${file.name}-${n}`;
      n++;
    }
    seen.add(name.toLowerCase());
    if (file.content.startsWith('data:image/')) {
      zip.file(name, file.content.split(',')[1] ?? '', { base64: true });
    } else {
      zip.file(name, file.content);
    }
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const safeName = projectName.replace(/[\\/:*?"<>|]/g, '-').trim() || 'firefly-project';
  downloadBlob(blob, `${safeName}.zip`);
}
