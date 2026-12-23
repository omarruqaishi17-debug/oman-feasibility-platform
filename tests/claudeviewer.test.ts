// The claude.ai version: Claude answers on the viewer's own account, with web search when the account offers it.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

type Call = { input: any; opts: any };
let calls: Call[] = [];

async function load(webSearch: boolean, reply: (c: Call) => any) {
  vi.resetModules();
  calls = [];
  const sample: any = async (input: any, opts: any = {}) => {
    calls.push({ input, opts });
    return reply({ input, opts });
  };
  sample.limits = async () => ({ maxPromptBytes: 262144, tools: { maxCount: 20 }, ...(webSearch ? { webSearch: true } : {}) });
  vi.stubGlobal('window', { claude: { use: async (n: string) => (n === 'sample' ? sample : null) } });
  return { client: await import('../src/ai/client'), research: await import('../src/ai/projectResearch'), storage: await import('../src/lib/storage') };
}

const input = { key: 'k', product: 'Ground calcium carbonate', idea: 'my secret family limestone idea', unit: 't', capacity: 100000, locationName: 'Sohar', model: { equipmentCost: 750000, tci: 2500000, price: 33.19, irr: 0.218, rawMaterials: [] } };

beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('blocked by the viewer'); })));
afterEach(() => vi.unstubAllGlobals());

describe('claude.ai viewer', () => {
  test('web search is reported only when the account offers it', async () => {
    expect((await (await load(true, () => ({}))).client.aiStatus())).toMatchObject({ mode: 'artifact', research: true });
    expect((await (await load(false, () => ({}))).client.aiStatus())).toMatchObject({ mode: 'artifact', research: false });
  });

  test('chat keeps its tools and never mixes them with web search', async () => {
    const { client } = await load(true, () => ({ text: 'ok' }));
    await client.ask('hi', { tools: [{ name: 't', description: 'd', inputSchema: { type: 'object' }, execute: () => 1 }] });
    expect(calls[0].opts.tools).toHaveLength(1);
    expect(calls[0].opts.webSearch).toBeUndefined();
  });

  test('a web question returns the answer with its sources, http links only', async () => {
    const { client } = await load(true, () => ({ text: 'VAT is 5%.', sources: [{ url: 'https://tms.taxoman.gov.om/x', title: 'Tax Authority' }, { url: 'javascript:alert(1)', title: 'bad' }] }));
    const r = await client.webAnswer('VAT rate?', 'Project: private name');
    expect(calls[0].opts).toMatchObject({ webSearch: true });
    expect(calls[0].opts.tools).toBeUndefined();
    expect(String(calls[0].input)).not.toContain('private name');
    expect(r.sources).toHaveLength(1);
  });

  test('project research checks each figure against the sites Claude returned and leaves the idea text out', async () => {
    const f = (url: string) => ({ kind: 'price', label: 'GCC price', value: 86.33, unit: 'USD/t', currency: 'USD', perUnit: 't', year: 2026, url, sourceTitle: 's', quote: 'GCC was USD 86.33 per tonne' });
    const { research } = await load(true, () => ({ text: JSON.stringify({ summary: 's', findings: [f('https://www.chemanalyst.com/a'), f('https://invented.example/a')] }), sources: [{ url: 'https://www.chemanalyst.com/a', title: 'ChemAnalyst' }] }));
    const r = await research.researchProject(input);
    expect(r.mode).toBe('claude');
    expect(r.findings.map((x) => x.verified)).toEqual([true, false]);
    expect(r.findings[0].omr).toBeCloseTo(33.19, 1);
    expect(String(calls[0].input)).not.toContain('secret family');
    // The viewer blocks direct requests, so the journal search must not be tried.
    expect(vi.mocked(fetch).mock.calls.filter(([u]) => /crossref|wikipedia/.test(String(u)))).toHaveLength(0);
  });

  test('without web search nothing is sent and the reason is given', async () => {
    const { research, client } = await load(false, () => ({ text: '' }));
    expect((await research.researchProject(input)).summary).toContain('not available');
    await expect(client.webAnswer('q', '')).rejects.toThrow('not available');
    expect(calls).toHaveLength(0);
  });

  test('a viewer who declines gets a clear message', async () => {
    const { client } = await load(true, () => { throw { code: 'not_granted', message: 'x' }; });
    await expect(client.webAnswer('q', '')).rejects.toThrow('declined');
  });
});
