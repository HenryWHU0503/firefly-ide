import { EditorFile, resolveRef } from './fileHelpers';
import { transpileForPreview } from './transpile';
import { bundleProject, projectNeedsBundling } from './bundler';

const CONSOLE_BRIDGE = `<script>
(function(){
  function send(level, args){
    try {
      parent.postMessage({ __mideConsole: true, level: level,
        text: Array.prototype.map.call(args, function(a){
          if (typeof a === 'string') return a;
          try { return JSON.stringify(a); } catch(e){ return String(a); }
        }).join(' ') }, '*');
    } catch(e){}
  }
  ['log','info','warn','error','debug'].forEach(function(level){
    var orig = console[level];
    console[level] = function(){ send(level, arguments); if (orig) orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(e){
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e){
    send('error', ['Unhandled rejection: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)]);
  });
})();
</` + `script>`;

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}
function escapeInlineStyle(code: string): string {
  return code.replace(/<\/style/gi, '<\\/style');
}

/**
 * Build a single self-contained HTML document for preview:
 * - <link rel="stylesheet" href="local.css">  -> inline <style>
 * - <script src="local.js"></script>          -> inline <script> (type preserved)
 * - project CSS/JS files not referenced by the entry HTML are auto-injected,
 *   so splitting a page into index.html + style.css + script.js just works.
 * External (http/https/CDN) references are left untouched.
 */
export async function buildPreviewDocument(
  files: EditorFile[],
  entry: EditorFile,
  options: { consoleCapture?: boolean } = {},
): Promise<string> {
  const byPath = new Map(files.map((f) => [f.name.toLowerCase(), f]));
  const used = new Set<string>([entry.id]);
  let html = entry.content;

  // Vite/React-style project: bundle the module graph with esbuild-wasm,
  // bare imports resolve through an esm.sh import map.
  if (projectNeedsBundling(files)) {
    const moduleScript = html.match(/<script\b[^>]*type\s*=\s*["']module["'][^>]*>/i)?.[0]
      ?? html.match(/<script\b[^>]*src\s*=\s*["'][^"']+\.(?:tsx?|jsx)["'][^>]*>/i)?.[0];
    const src = moduleScript?.match(/src\s*=\s*["']([^"']+)["']/i)?.[1];
    const resolved = src ? resolveRef(entry.name, src) : null;
    const entryScript = resolved
      ? files.find((f) => f.name.toLowerCase() === resolved.toLowerCase())
      : files.find((f) => /(^|\/)main\.(tsx?|jsx?)$/i.test(f.name));
    if (entryScript) {
      if (moduleScript) html = html.replace(moduleScript, '');
      // inline plain css links, leave the rest of the HTML as-is
      html = html.replace(/<link\b[^>]*>/gi, (tag) => {
        if (!/rel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) return tag;
        const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
        const file = href ? byPath.get((resolveRef(entry.name, href) ?? '').toLowerCase()) : undefined;
        return file ? `<style>\n${escapeInlineStyle(file.content)}\n</style>` : tag;
      });
      let bundleHtml: string;
      try {
        const { code, importMap } = await bundleProject(files, entryScript.name);
        bundleHtml =
          `<script type="importmap">${JSON.stringify({ imports: importMap })}</` + 'script>' +
          `<script type="module">\n${escapeInlineScript(code)}\n</` + 'script>';
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        bundleHtml =
          `<pre style="margin:16px;padding:16px;border-radius:12px;background:#26251e;color:#ffb4a2;` +
          `font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap">打包失败（Vite/React 预览）：\n${
            message.replace(/</g, '&lt;')
          }</pre>` +
          `<script>console.error(${JSON.stringify(`打包失败：${message}`)})</` + 'script>';
      }
      html = /<\/body>/i.test(html)
        ? html.replace(/<\/body>/i, `${bundleHtml}\n</body>`)
        : `${html}\n${bundleHtml}`;
      if (options.consoleCapture !== false) {
        html = /<head[^>]*>/i.test(html)
          ? html.replace(/<head[^>]*>/i, (m) => `${m}\n${CONSOLE_BRIDGE}`)
          : `${CONSOLE_BRIDGE}\n${html}`;
      }
      return html;
    }
  }

  const lookup = (ref: string): EditorFile | undefined => {
    const resolved = resolveRef(entry.name, ref);
    if (!resolved) return undefined;
    const hit = byPath.get(resolved.toLowerCase());
    if (hit) used.add(hit.id);
    return hit;
  };

  // Inline local stylesheets
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/rel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) return tag;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) return tag;
    const file = lookup(href);
    if (!file) return tag;
    return `<style data-mide-src="${file.name}">\n${escapeInlineStyle(file.content)}\n</style>`;
  });

  // Local images -> data URLs stored in the file content
  html = html.replace(/(<img\b[^>]*\bsrc=)(["'])([^"']+)\2/gi, (whole, pre, quote, ref) => {
    const file = lookup(ref);
    if (!file || !file.content.startsWith('data:image/')) return whole;
    return `${pre}${quote}${file.content}${quote}`;
  });
  html = html.replace(/(url\(\s*)(["']?)([^)"']+)\2(\s*\))/gi, (whole, pre, quote, ref, post) => {
    const file = lookup(ref);
    if (!file || !file.content.startsWith('data:image/')) return whole;
    return `${pre}${file.content}${post}`;
  });

  // Inline local scripts (async because TS/JSX transpilation lazy-loads sucrase)
  const scriptJobs: { whole: string; replacement: Promise<string> }[] = [];
  html.replace(/<script\b([^>]*)>\s*<\/script>/gi, (whole, attrs: string) => {
    const src = attrs.match(/src\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!src) return whole;
    const file = lookup(src);
    if (!file) return whole;
    const type = attrs.match(/type\s*=\s*["']([^"']+)["']/i)?.[1];
    const typeAttr = type ? ` type="${type}"` : '';
    scriptJobs.push({
      whole,
      replacement: transpileForPreview(file.content, file.name).then(
        (code) => `<script${typeAttr} data-mide-src="${file.name}">\n${escapeInlineScript(code)}\n</` + 'script>',
      ),
    });
    return whole;
  });
  for (const job of scriptJobs) {
    html = html.replace(job.whole, await job.replacement);
  }

  // Auto-inject unreferenced project CSS/JS (same directory level or root)
  const extraCss = files.filter((f) => f.language === 'css' && !used.has(f.id));
  const extraJs = files.filter(
    (f) => (f.language === 'javascript' || f.language === 'typescript') && !used.has(f.id),
  );
  if (extraCss.length) {
    const styles = extraCss
      .map((f) => `<style data-mide-src="${f.name}">\n${escapeInlineStyle(f.content)}\n</style>`)
      .join('\n');
    html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${styles}\n</head>`) : `${styles}\n${html}`;
  }
  if (extraJs.length) {
    const parts = await Promise.all(extraJs.map(async (f) =>
      `<script data-mide-src="${f.name}">\n${escapeInlineScript(await transpileForPreview(f.content, f.name))}\n</` + 'script>'));
    const scripts = parts.join('\n');
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${scripts}\n</body>`) : `${html}\n${scripts}`;
  }

  if (options.consoleCapture) {
    html = /<head[^>]*>/i.test(html)
      ? html.replace(/<head[^>]*>/i, (m) => `${m}\n${CONSOLE_BRIDGE}`)
      : `${CONSOLE_BRIDGE}\n${html}`;
  }
  return html;
}

export function findEntryFile(files: EditorFile[], activeId: string | null): EditorFile | null {
  const active = files.find((f) => f.id === activeId);
  if (active?.language === 'html') return active;
  return (
    files.find((f) => f.name.toLowerCase() === 'index.html') ??
    files.find((f) => f.language === 'html') ??
    null
  );
}
