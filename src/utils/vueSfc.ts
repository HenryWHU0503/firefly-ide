/**
 * Compile a Vue 3 single-file component to plain JS for the preview bundler,
 * using @vue/compiler-sfc lazy-loaded from esm.sh (same version family as the
 * runtime the import map serves).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let compilerPromise: Promise<any> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function loadCompiler(): Promise<any> {
  if (!compilerPromise) {
    // @ts-expect-error runtime CDN module, no types
    compilerPromise = import(/* @vite-ignore */ 'https://esm.sh/@vue/compiler-sfc@3.5.13');
  }
  return compilerPromise;
}

function hashId(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16).slice(0, 8);
}

export async function compileVueSfc(source: string, filename: string): Promise<string> {
  const { parse, compileScript, compileTemplate, compileStyle } = await loadCompiler();
  const { descriptor, errors } = parse(source, { filename });
  if (errors.length) {
    throw new Error(`${filename} 解析失败：${errors.map((e: Error) => e.message).join('；')}`);
  }
  const id = hashId(filename);
  const scopeId = `data-v-${id}`;
  const hasScoped = descriptor.styles.some((s: { scoped?: boolean }) => s.scoped);

  let code: string;
  let bindingMetadata: unknown;
  if (descriptor.scriptSetup || descriptor.script) {
    const compiled = compileScript(descriptor, {
      id,
      inlineTemplate: Boolean(descriptor.scriptSetup && descriptor.template),
      templateOptions: hasScoped ? { scoped: true, compilerOptions: { scopeId } } : undefined,
    });
    code = compiled.content;
    bindingMetadata = compiled.bindings;
  } else {
    code = 'const __sfc__ = {};';
  }

  // Normalise the default export so we can attach render/scope/styles.
  if (/export\s+default/.test(code)) {
    code = code.replace(/export\s+default/, 'const __sfc__ =');
  } else if (!code.includes('__sfc__')) {
    code += '\nconst __sfc__ = {};';
  }

  if (descriptor.template && !descriptor.scriptSetup) {
    const tpl = compileTemplate({
      source: descriptor.template.content,
      filename,
      id,
      scoped: hasScoped,
      compilerOptions: {
        bindingMetadata,
        ...(hasScoped ? { scopeId } : {}),
      },
    });
    if (tpl.errors.length) {
      throw new Error(`${filename} 模板编译失败：${tpl.errors.map(String).join('；')}`);
    }
    code += `\n${tpl.code.replace('export function render', 'function render')}\n__sfc__.render = render;`;
  }

  if (hasScoped) code += `\n__sfc__.__scopeId = ${JSON.stringify(scopeId)};`;

  for (const style of descriptor.styles) {
    let css: string = style.content;
    if (style.scoped) {
      const out = compileStyle({ source: css, filename, id: scopeId, scoped: true });
      if (out.errors.length) {
        throw new Error(`${filename} 样式编译失败：${out.errors.map(String).join('；')}`);
      }
      css = out.code;
    }
    code +=
      `\n{ const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)};` +
      ` document.head.appendChild(s); }`;
  }

  code += '\nexport default __sfc__;';
  return code;
}
