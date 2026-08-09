import JSZip from 'jszip';
import { EditorFile } from './fileHelpers';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportSingleFile(file: EditorFile) {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, file.name);
}

export async function exportProjectZip(files: EditorFile[], projectName = 'mobile-ide-project') {
  const zip = new JSZip();
  files.forEach((file) => {
    zip.file(file.name, file.content);
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `${projectName}.zip`);
}
