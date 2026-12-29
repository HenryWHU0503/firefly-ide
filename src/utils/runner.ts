
function escapeInline(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

const CONSOLE_BRIDGE = `<script>
(function(){
  function send(level,args){try{parent.postMessage({__mideConsole:true,level:level,text:Array.prototype.map.call(args,function(a){if(typeof a==='string')return a;try{return JSON.stringify(a)}catch(e){return String(a)}}).join(' ')},'*')}catch(e){}}
  ['log','info','warn','error','debug'].forEach(function(l){var o=console[l];console[l]=function(){send(l,arguments);if(o)o.apply(console,arguments)}});
  window.addEventListener('error',function(e){send('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')])});
  window.addEventListener('unhandledrejection',function(e){send('error',['Unhandled rejection: '+(e.reason&&e.reason.message?e.reason.message:e.reason)])});
})();
</` + `script>`;

/** Run a JS file in the sandboxed preview iframe with console capture. */
import { transpileForPreview } from './transpile';

export async function buildJsRunDocument(code: string, filename: string): Promise<string> {
  code = await transpileForPreview(code, filename);
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">${CONSOLE_BRIDGE}
<style>body{font-family:system-ui,sans-serif;padding:24px;color:#26251e;background:#fafaf7}code{background:#efeee8;padding:2px 6px;border-radius:6px}</style>
</head><body><h3>▶ 运行 ${filename}</h3><p>输出在下方控制台面板。也可以在代码里操作 <code>document.body</code>，结果会显示在这里。</p>
<script>\n${escapeInline(code)}\n</` + `script></body></html>`;
}

/** Render Markdown to a styled preview document (scripts stripped). */
export async function buildMarkdownDocument(md: string, filename: string): Promise<string> {
  const { marked } = await import('marked');
  const raw = marked.parse(md, { async: false }) as string;
  const safe = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/href="javascript:[^"]*"/gi, 'href="#"');
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${filename}</title>
<style>
body{font-family:-apple-system,"PingFang SC","Noto Sans SC",sans-serif;max-width:760px;margin:0 auto;padding:32px 24px 64px;color:#26251e;background:#fafaf7;line-height:1.75}
h1,h2,h3{letter-spacing:-0.02em;line-height:1.25}h1{font-size:32px}h2{font-size:24px;border-bottom:1px solid #e6e5e0;padding-bottom:8px}
a{color:#d04200}code{background:#efeee8;padding:2px 6px;border-radius:6px;font-size:.9em}
pre{background:#26251e;color:#eceade;padding:16px;border-radius:12px;overflow:auto}pre code{background:none;color:inherit;padding:0}
blockquote{border-left:3px solid #f54e00;margin:0;padding:4px 16px;color:#5a5852}
table{border-collapse:collapse}th,td{border:1px solid #e6e5e0;padding:6px 12px}
img{max-width:100%}hr{border:none;border-top:1px solid #e6e5e0}
</style></head><body>${safe}</body></html>`;
}
