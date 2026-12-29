/**
 * Transpile TS/TSX/JSX to plain JS for preview (sucrase, lazy-loaded so it
 * stays out of the main bundle). Returns original code for plain JS.
 */
export async function transpileForPreview(code: string, filename: string): Promise<string> {
  const lower = filename.toLowerCase();
  const isTs = lower.endsWith('.ts') || lower.endsWith('.tsx');
  const isJsx = lower.endsWith('.jsx') || lower.endsWith('.tsx');
  if (!isTs && !isJsx) return code;
  try {
    const { transform } = await import('sucrase');
    const result = transform(code, {
      transforms: [...(isTs ? ['typescript' as const] : []), ...(isJsx ? ['jsx' as const] : [])],
      jsxRuntime: 'classic',
      production: true,
    });
    return result.code;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return `console.error(${JSON.stringify(`转译 ${filename} 失败：${msg}`)});`;
  }
}
