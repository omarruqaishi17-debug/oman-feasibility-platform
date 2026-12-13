// Live research (13 Dec): every project is researched online; costs scale with capacity everywhere.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DB_VERSION, val } from '../src/data/db';
import { TEMPLATES } from '../src/data/templates';
import { buildInputs, newSpec } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';
import { checkFindings, researchProject, toOmr, type ResearchInput } from '../src/ai/projectResearch';
import { keylessSearch, tierOf } from '../src/ai/webSources';

const spec = (templateId: string, capacity: number | null, extra: Record<string, unknown> = {}) => ({ ...newSpec({ idea: templateId, templateId, name: templateId, capacity, budget: null, locationId: 'sohar_fz', dbVersion: DB_VERSION }), ...extra }) as any;

describe('every size-dependent value follows the capacity', () => {
  test.each(TEMPLATES.map((t) => [t.id]))('%s: equipment, investment, staff and land grow with capacity', (id) => {
    const t = TEMPLATES.find((x) => x.id === id)!;
    const small = buildInputs(spec(id, t.capacityRef * 0.15)).inputs;
    const big = buildInputs(spec(id, t.capacityRef)).inputs;
    expect(big.equipmentCost).toBeGreaterThan(small.equipmentCost * 1.5);
    expect(big.landArea).toBeGreaterThan(small.landArea);
    const staff = (x: typeof big) => x.labour.reduce((s, l) => s + l.count, 0);
    expect(staff(big)).toBeGreaterThanOrEqual(staff(small));
    // …but less than in proportion (economy of scale) unless the item is modular.
    expect(big.equipmentCost / small.equipmentCost).toBeLessThanOrEqual(1 / 0.15 + 1e-6);
  });

  test('Sulphur 80% WDG: 15,000 and 100,000 t/yr have different equipment prices', () => {
    const a = analyse(spec('sulphur_wdg', 15000), 10);
    const b = analyse(spec('sulphur_wdg', 100000), 10);
    expect(b.result.inputs.equipmentCost / a.result.inputs.equipmentCost).toBeGreaterThan(2.5);
    expect(b.result.kpis.tci).toBeGreaterThan(a.result.kpis.tci * 2);
    // every item of the equipment list changes
    a.built.equipmentLines.forEach((l, k) => expect(b.built.equipmentLines[k].cost).toBeGreaterThan(l.cost));
    expect(['Feasible', 'Highly feasible']).toContain(a.decision.cls);
  });

  test('an equipment cost typed at one capacity rescales when the capacity changes', () => {
    const o = { equipmentCost: { value: 1_000_000, by: 'user', at: '2026-12-13', atCapacity: 15000 } };
    const at15 = buildInputs(spec('sulphur_wdg', 15000, { overrides: o })).inputs.equipmentCost;
    const at100 = buildInputs(spec('sulphur_wdg', 100000, { overrides: o })).inputs.equipmentCost;
    expect(at15).toBeCloseTo(1_000_000, 0);
    expect(at100).toBeCloseTo(1_000_000 * Math.pow(100000 / 15000, 0.6), -2);
  });

  test('staff numbers typed at one capacity rescale (rounded, at least 1)', () => {
    const o = { 'labour.3.count': { value: 10, by: 'user', at: '2026-12-13', atCapacity: 5000 } };
    expect(buildInputs(spec('sulphur_wdg', 5000, { overrides: o })).inputs.labour[3].count).toBe(10);
    expect(buildInputs(spec('sulphur_wdg', 50000, { overrides: o })).inputs.labour[3].count).toBe(Math.round(10 * Math.pow(10, 0.4)));
  });
});

const input: ResearchInput = { key: 'k', product: 'Sulphur 80% WDG', idea: 'sulfur 80 wdg plant', unit: 't', capacity: 15000, locationName: 'Sohar Freezone', model: { equipmentCost: 600_000, tci: 1_600_000, price: 634, irr: 0.7, rawMaterials: [{ name: 'Sulphur technical (≥ 99.5% S)', price: 294, unit: 't' }] } };

describe('figures found online are checked before they can be used', () => {
  const docs = [{ title: 'Economics of wettable sulphur granules', url: 'https://doi.org/10.1/abc', publisher: 'J. Agrochem', year: 2021, snippet: 'A 5,000 t/yr plant requires plant and machinery of USD 1,200,000 and sells at USD 1,650 per tonne.', via: 'crossref' as const, tier: 'peer-reviewed' as const }];
  test('quote found in the retrieved text → verified, converted to OMR and rescaled to the project capacity', () => {
    const [f] = checkFindings([{ kind: 'equipment_cost', label: 'P&M 5,000 t/yr', value: 1200000, unit: 'USD', currency: 'USD', refCapacity: 5000, url: 'https://doi.org/10.1/abc', quote: 'plant and machinery of USD 1,200,000' }], { docs, groundedHosts: null, input });
    expect(f.verified).toBe(true);
    expect(f.omr).toBeCloseTo(1_200_000 * val('fx.usd_omr'), 0);
    expect(f.scaledOmr).toBeCloseTo(f.omr! * Math.pow(3, 0.6), 0);
    expect(f.ratio).toBeCloseTo(f.scaledOmr! / 600_000, 6);
  });
  test('price per kg is compared per tonne', () => {
    const [f] = checkFindings([{ kind: 'price', label: 'ex-works', value: 1.65, unit: 'USD/kg', currency: 'USD', perUnit: 'kg', url: 'https://doi.org/10.1/abc', quote: 'sells at USD 1,650 per tonne' }], { docs, groundedHosts: null, input });
    expect(f.omr).toBeCloseTo(1650 * val('fx.usd_omr'), 1);
  });
  test('invented quote, unknown address or number missing from the quote → not verified', () => {
    const r = checkFindings(
      [
        { kind: 'price', value: 900, currency: 'USD', url: 'https://doi.org/10.1/abc', quote: 'the price is USD 900 per tonne' },
        { kind: 'price', value: 900, currency: 'USD', url: 'https://example.com/x', quote: 'USD 900' },
        { kind: 'price', value: 777, currency: 'USD', url: 'https://doi.org/10.1/abc', quote: 'sells at USD 1,650 per tonne' },
      ],
      { docs, groundedHosts: null, input },
    );
    expect(r.every((f) => !f.verified)).toBe(true);
  });
  test('Google mode: the site must be among the pages Google returned', () => {
    const r = checkFindings(
      [
        { kind: 'price', value: 1650, currency: 'USD', perUnit: 't', url: 'https://www.niir.org/report', quote: 'USD 1,650 per tonne' },
        { kind: 'price', value: 1650, currency: 'USD', perUnit: 't', url: 'https://made-up.example/x', quote: 'USD 1,650 per tonne' },
      ],
      { docs: [], groundedHosts: new Set(['niir.org']), input },
    );
    expect(r.find((f) => f.url.includes('niir'))!.verified).toBe(true);
    expect(r.find((f) => f.url.includes('made-up'))!.verified).toBe(false);
  });
  test('currencies without a cited rate are not converted', () => {
    expect(toOmr(100, 'INR')).toBeNull();
    expect(toOmr(100, 'EUR')).toBeCloseTo(100 * val('fx.eur_usd') * val('fx.usd_omr'), 6);
  });
  test('source tiers', () => {
    expect(tierOf('https://www.worldbank.org/x')).toBe('official');
    expect(tierOf('https://doi.org/10.1/x')).toBe('peer-reviewed');
    expect(tierOf('https://www.squ.edu.om/x')).toBe('peer-reviewed');
    expect(tierOf('https://www.niir.org/x')).toBe('industry');
    expect(tierOf('https://some-blog.example/x')).toBe('other');
  });
});

describe('live search without a key', () => {
  afterEach(() => vi.unstubAllGlobals());
  const fakeFetch = (async (url: string) => {
    if (url.includes('crossref')) return new Response(JSON.stringify({ message: { items: [{ DOI: '10.1/abc', title: ['Sulphur 80% WDG <i>granules</i>'], 'container-title': ['J. Agrochem'], issued: { 'date-parts': [[2021]] }, abstract: '<jats:p>Plant and machinery USD 1,200,000.</jats:p>' }] } }));
    if (url.includes('wikipedia')) return new Response(JSON.stringify({ query: { pages: { 1: { index: 1, title: 'Sulfur', fullurl: 'https://en.wikipedia.org/wiki/Sulfur', extract: 'Sulfur is used as a fungicide.' } } } }));
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;
  test('Crossref + Wikipedia results are merged, de-duplicated and cleaned', async () => {
    const r = await keylessSearch('Sulphur 80% WDG', undefined, fakeFetch);
    expect(r.errors).toEqual([]);
    expect(r.docs.map((d) => d.url)).toEqual(['https://doi.org/10.1/abc', 'https://en.wikipedia.org/wiki/Sulfur']);
    expect(r.docs[0].title).toBe('Sulphur 80% WDG granules');
    expect(r.docs[0].snippet).toBe('Plant and machinery USD 1,200,000.');
  });
  test('a project without an AI key still gets live sources, never invented figures', async () => {
    vi.stubGlobal('fetch', fakeFetch);
    const r = await researchProject(input);
    expect(r.mode).toBe('literature');
    expect(r.docs.length).toBe(2);
    expect(r.findings).toEqual([]);
  });
  test('a failing service is reported, not hidden', async () => {
    const r = await keylessSearch('x', undefined, (async () => { throw new Error('offline'); }) as unknown as typeof fetch);
    expect(r.docs).toEqual([]);
    expect(r.errors.length).toBe(4);
  });
});

describe('with a Gemini key (browser mode)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const store: Record<string, string> = { 'ofp.geminiKey': 'test-key' };
  const ls = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] };
  const answer = { summary: 'Published Indian project reports find 5,000 t/yr WDG units profitable.', findings: [
    { kind: 'equipment_cost', label: 'Plant & machinery, 6,500 t/yr', value: 480000, unit: 'USD', currency: 'USD', refCapacity: 6500, year: 2024, url: 'https://www.niir.org/wdg', sourceTitle: 'NIIR', quote: 'plant and machinery USD 480,000' },
    { kind: 'irr', label: 'IRR', value: 28, unit: '%', currency: null, url: 'https://www.niir.org/wdg', sourceTitle: 'NIIR', quote: 'IRR of 28%' },
    { kind: 'price', label: 'invented', value: 2000, unit: 'USD/t', currency: 'USD', perUnit: 't', url: 'https://not-searched.example/', sourceTitle: 'x', quote: 'USD 2,000' },
  ] };
  test('Google-grounded research: findings kept only from sites Google returned', async () => {
    const calls: string[] = [];
    vi.stubGlobal('localStorage', ls);
    vi.stubGlobal('fetch', (async (url: string, init?: RequestInit) => {
      calls.push(String(url));
      if (String(url).includes('generativelanguage')) {
        expect((init!.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] }, groundingMetadata: { webSearchQueries: ['sulphur 80 wdg plant cost'], groundingChunks: [{ web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc', title: 'niir.org' } }] } }] }));
      }
      if (String(url).includes('crossref')) return new Response(JSON.stringify({ message: { items: [] } }));
      if (String(url).includes('wikipedia')) return new Response(JSON.stringify({ query: { pages: {} } }));
      return new Response('', { status: 404 });
    }) as unknown as typeof fetch);
    const { resetAiStatus } = await import('../src/ai/client');
    expect((await resetAiStatus()).mode).toBe('browser');
    const r = await researchProject(input);
    expect(r.mode).toBe('google');
    expect(r.queries).toEqual(['sulphur 80 wdg plant cost']);
    const eq = r.findings.find((f) => f.kind === 'equipment_cost')!;
    expect(eq.verified).toBe(true);
    expect(eq.tier).toBe('industry');
    expect(eq.scaledOmr).toBeCloseTo(480000 * val('fx.usd_omr') * Math.pow(15000 / 6500, 0.6), 0);
    expect(r.findings.find((f) => f.label === 'invented')!.verified).toBe(false);
    expect(calls.some((u) => u.includes('gemini-3.8-flash:generateContent'))).toBe(true);
  });
  test('free key without Google Search: the AI reads the live journal results instead', async () => {
    vi.stubGlobal('localStorage', ls);
    vi.stubGlobal('fetch', (async (url: string, init?: RequestInit) => {
      if (String(url).includes('generativelanguage')) {
        const body = JSON.parse(String(init!.body));
        if (body.tools) return new Response(JSON.stringify({ error: { message: 'Search grounding is not available on the free tier' } }), { status: 429 });
        expect(body.contents[0].parts[0].text).toContain('DOCUMENTS');
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ summary: 's', findings: [{ kind: 'equipment_cost', label: 'P&M', value: 1200000, unit: 'USD', currency: 'USD', refCapacity: 5000, url: 'https://doi.org/10.1/abc', quote: 'Plant and machinery USD 1,200,000.' }] }) }] } }] }));
      }
      if (String(url).includes('crossref')) return new Response(JSON.stringify({ message: { items: [{ DOI: '10.1/abc', title: ['WDG economics'], abstract: 'Plant and machinery USD 1,200,000.' }] } }));
      if (String(url).includes('wikipedia')) return new Response(JSON.stringify({ query: { pages: {} } }));
      return new Response('', { status: 404 });
    }) as unknown as typeof fetch);
    const { resetAiStatus } = await import('../src/ai/client');
    await resetAiStatus();
    const r = await researchProject(input);
    expect(r.mode).toBe('literature+ai');
    expect(r.findings[0].verified).toBe(true);
    expect(r.errors.join(' ')).toMatch(/not allowed for this AI key/);
  });
});

describe('what is researched', async () => {
  const { researchSubject } = await import('../src/ui/LiveResearch');
  const { classifyOffline } = await import('../src/ai/agents');
  const subj = (idea: string) => {
    const id = classifyOffline(idea).templateId;
    return researchSubject({ idea, templateId: id }, TEMPLATES.find((t) => t.id === id)!);
  };
  test('a product the platform knows is researched under its industry name', () => {
    expect(subj('Sulfur 80 WDG plant')).toEqual({ product: TEMPLATES.find((t) => t.id === 'sulphur_wdg')!.name, standIn: false });
  });
  test.each([
    ['A factory producing graphene from date palm waste in Duqm', 'graphene from date palm waste'],
    ['Lithium battery recycling plant 5,000 t/yr in Sohar', 'Lithium battery recycling'],
    ['electric scooter assembly', 'electric scooter assembly'],
  ])('a new idea “%s” is researched by its own words', (idea, product) => {
    expect(subj(idea)).toEqual({ product, standIn: true });
  });
});
