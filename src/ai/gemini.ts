// Google Gemini called straight from the web page (no server needed). The Gemini API accepts browser
// calls (CORS). The key comes from, in order: the key the user saved in Settings (this browser only) or the
// key baked into the public build (VITE_GEMINI_API_KEY, which should be restricted to the site's address
// in Google Cloud → Credentials → Website restrictions).
// Models: Flash models are free of charge on the Gemini API free tier. "Grounding with Google Search" is
// NOT in the free tier for these models (Gemini API pricing page, Oct 2026); with billing switched on the
// first searches each month are free. The code therefore tries Google Search and, if the key may not use it,
// falls back to reading live Crossref / Wikipedia results (see projectResearch.ts).

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const KEY_PREF = 'ofp.geminiKey';

export function geminiKey(): string {
  try {
    const k = globalThis.localStorage?.getItem(KEY_PREF);
    if (k) return k;
  } catch {
    /* storage blocked */
  }
  return ((import.meta as any).env?.VITE_GEMINI_API_KEY as string | undefined) ?? '';
}
export function geminiKeySource(): 'browser' | 'site' | null {
  try {
    if (globalThis.localStorage?.getItem(KEY_PREF)) return 'browser';
  } catch {
    /* ignore */
  }
  return (import.meta as any).env?.VITE_GEMINI_API_KEY ? 'site' : null;
}
export function setGeminiKey(k: string) {
  try {
    if (k.trim()) globalThis.localStorage?.setItem(KEY_PREF, k.trim());
    else globalThis.localStorage?.removeItem(KEY_PREF);
  } catch {
    /* ignore */
  }
}

let workingModel: string | null = null;
/** null = not tried yet; true/false once Google Search grounding was tried with this key. */
export let searchAllowed: boolean | null = null;

export class GeminiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function post(model: string, body: unknown, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<any> {
  const r = await fetcher(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey() },
    body: JSON.stringify(body),
    signal,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new GeminiError(j?.error?.message || `Gemini HTTP ${r.status}`, r.status);
  return j;
}

/** Try the models in order until one exists for this key (models are retired over time). */
export async function generate(body: unknown, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<any> {
  const list = workingModel ? [workingModel, ...GEMINI_MODELS.filter((m) => m !== workingModel)] : GEMINI_MODELS;
  let last: unknown;
  for (const m of list) {
    try {
      const j = await post(m, body, signal, fetcher);
      workingModel = m;
      return { ...j, modelVersion: j.modelVersion || m };
    } catch (e) {
      last = e;
      // 404 = model retired / not offered to this key → next model. Anything else is a real error.
      if (!(e instanceof GeminiError) || e.status !== 404) throw e;
    }
  }
  throw last;
}

/** Check a key: a tiny request that costs nothing on the free tier. */
export async function testGeminiKey(signal?: AbortSignal): Promise<string> {
  const j = await generate({ contents: [{ role: 'user', parts: [{ text: 'Reply with the single word OK.' }] }], generationConfig: { maxOutputTokens: 20 } }, signal);
  return String(j.modelVersion);
}

function cleanSchema(s: any): any {
  if (!s || typeof s !== 'object') return s;
  if (Array.isArray(s)) return s.map(cleanSchema);
  const out: any = {};
  for (const [k, v] of Object.entries(s)) {
    if (['additionalProperties', '$schema', 'default', 'examples', 'title'].includes(k)) continue;
    out[k] = k === 'properties' ? Object.fromEntries(Object.entries(v as object).map(([pk, pv]) => [pk, cleanSchema(pv)])) : cleanSchema(v);
  }
  return out;
}

/** Anthropic-style messages → Gemini contents (same shapes the server path uses). */
export function toContents(messages: any[]): any[] {
  const names = new Map<string, string>();
  const contents: any[] = [];
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    const blocks = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : Array.isArray(m.content) ? m.content : [];
    const parts: any[] = [];
    for (const b of blocks) {
      if (b.type === 'text' && b.text) parts.push({ text: String(b.text) });
      else if (b.type === 'tool_use') {
        names.set(b.id, b.name);
        parts.push({ functionCall: { name: b.name, args: b.input ?? {} }, ...(b.signature ? { thoughtSignature: b.signature } : {}) });
      } else if (b.type === 'tool_result') {
        const text = typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? '');
        parts.push({ functionResponse: { name: names.get(b.tool_use_id) ?? 'tool', response: { content: text, is_error: Boolean(b.is_error) } } });
      }
    }
    if (parts.length) contents.push({ role, parts });
  }
  return contents;
}

/** Same contract as the server's /api/ai: { text, content, stop_reason }. */
export async function geminiChat(o: { system?: string; messages: any[]; tools?: { name: string; description: string; input_schema: unknown }[]; maxTokens?: number; signal?: AbortSignal }): Promise<{ text: string; content: any[]; stop_reason: string }> {
  const body: any = { contents: toContents(o.messages), generationConfig: { maxOutputTokens: Math.min(o.maxTokens ?? 8000, 32000) } };
  if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
  if (o.tools?.length) body.tools = [{ functionDeclarations: o.tools.map((t) => ({ name: t.name, description: t.description, parameters: cleanSchema(t.input_schema) })) }];
  const j = await generate(body, o.signal);
  const cand = j.candidates?.[0];
  if (!cand) return { text: '', content: [], stop_reason: j.promptFeedback?.blockReason ? 'refusal' : 'end_turn' };
  const content: any[] = [];
  let k = 0;
  for (const p of cand.content?.parts ?? []) {
    if (p.thought) continue;
    if (p.text) content.push({ type: 'text', text: p.text });
    else if (p.functionCall) content.push({ type: 'tool_use', id: `gem_${Date.now().toString(36)}_${k++}`, name: p.functionCall.name, input: p.functionCall.args ?? {}, ...(p.thoughtSignature ? { signature: p.thoughtSignature } : {}) });
  }
  const stop = content.some((b) => b.type === 'tool_use') ? 'tool_use' : cand.finishReason === 'SAFETY' ? 'refusal' : 'end_turn';
  return { text: content.filter((b) => b.type === 'text').map((b) => b.text).join(''), content, stop_reason: stop };
}

export interface GroundedResult {
  text: string;
  sources: { url: string; title: string }[];
  queries: string[];
  model: string;
}

/** Answer with Google Search grounding. Throws GeminiError when this key may not use Google Search. */
export async function geminiSearch(prompt: string, system: string, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<GroundedResult> {
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], systemInstruction: { parts: [{ text: system }] }, tools: [{ google_search: {} }], generationConfig: { maxOutputTokens: 8000 } };
  try {
    const j = await generate(body, signal, fetcher);
    searchAllowed = true;
    const cand = j.candidates?.[0];
    const gm = cand?.groundingMetadata ?? {};
    const sources = (gm.groundingChunks ?? [])
      .map((c: any) => c.web)
      .filter((w: any) => w && /^https:\/\//.test(w.uri ?? ''))
      .map((w: any) => ({ url: String(w.uri).slice(0, 800), title: String(w.title ?? w.domain ?? '').slice(0, 200) }));
    return { text: (cand?.content?.parts ?? []).filter((p: any) => p.text && !p.thought).map((p: any) => p.text).join(''), sources, queries: gm.webSearchQueries ?? [], model: j.modelVersion };
  } catch (e) {
    // 400/403 = tool not allowed for this key or model, 429 = monthly search allowance used up.
    if (e instanceof GeminiError && [400, 403, 429].includes(e.status)) searchAllowed = false;
    throw e;
  }
}
