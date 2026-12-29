/** Ask an OpenAI-compatible endpoint to continue the code at the cursor. */
export async function aiComplete(
  endpoint: string,
  key: string,
  model: string,
  filename: string,
  before: string,
  after: string,
): Promise<string> {
  const base = endpoint.replace(/\/$/, '');
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content:
            'You are a code completion engine. Continue the code exactly at the cursor. ' +
            'Output ONLY the code to insert, no explanations, no markdown fences.',
        },
        {
          role: 'user',
          content: `File: ${filename}\n--- code before cursor ---\n${before.slice(-4000)}\n--- code after cursor ---\n${after.slice(0, 1000)}\nContinue at the cursor:`,
        },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`AI 接口 ${res.status}：${body.error?.message ?? '请求失败'}`);
  }
  const data = await res.json();
  let text: string = data.choices?.[0]?.message?.content ?? '';
  text = text.replace(/^```[\w-]*\n?/, '').replace(/\n?```$/, '');
  return text;
}
