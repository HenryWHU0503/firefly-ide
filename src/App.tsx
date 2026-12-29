import { useEffect, useState } from 'react';
import EditorPage from '@/pages/EditorPage';
import { decodeShareLink } from '@/utils/share';
import { buildPreviewDocument } from '@/utils/preview';

/** Standalone preview for shared links: #preview=... renders the project full-screen. */
function SharedPreview() {
  const [doc, setDoc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    decodeShareLink(location.hash).then(async (result) => {
      if (result) setDoc(await buildPreviewDocument(result.files, result.entry));
      else setFailed(true);
    });
  }, []);

  if (failed) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-[#26251e] p-6 text-center text-stone-300">
        <p className="text-lg font-semibold">这个预览链接打不开</p>
        <p className="text-sm text-stone-500">链接可能被截断了，重新复制完整链接再试。</p>
        <a href={location.pathname} className="mt-2 rounded-lg bg-[#f54e00] px-4 py-2.5 text-sm font-medium text-white">
          打开萤火
        </a>
      </div>
    );
  }
  if (!doc) {
    return <div className="flex h-dvh items-center justify-center bg-white text-sm text-stone-400">正在加载预览…</div>;
  }
  return (
    <div className="flex h-dvh flex-col">
      <iframe
        title="shared preview"
        srcDoc={doc}
        className="min-h-0 flex-1 border-0 bg-white"
        sandbox="allow-scripts allow-modals allow-forms allow-popups allow-downloads"
      />
      <a
        href={location.pathname}
        className="flex h-9 shrink-0 items-center justify-center bg-[#26251e] text-xs text-stone-400 transition-colors hover:text-white"
      >
        由萤火生成的预览 · 点这里打开编辑器
      </a>
    </div>
  );
}

export default function App() {
  const [isPreview, setIsPreview] = useState(() => location.hash.startsWith('#preview='));
  useEffect(() => {
    const onHash = () => setIsPreview(location.hash.startsWith('#preview='));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return isPreview ? <SharedPreview /> : <EditorPage />;
}
