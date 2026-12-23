// Live internet sources that need no API key and allow calls from a web page (CORS):
//  - Crossref REST API (api.crossref.org): metadata of 150 M+ journal articles, reports and books with DOIs.
//  - Wikipedia API (en.wikipedia.org, origin=*): encyclopaedic overview of the product and its process.
// Each result carries its URL, publisher and year, so the user can open and check it. Nothing is invented:
// when a service is down, the result says so and the rest of the research continues.

export type SourceTier = 'official' | 'peer-reviewed' | 'industry' | 'reference' | 'other';

export interface WebDoc {
  title: string;
  url: string;
  publisher: string;
  year: number | null;
  snippet: string; // abstract / extract (plain text, may be empty)
  via: 'crossref' | 'wikipedia' | 'google' | 'server' | 'claude';
  tier: SourceTier;
}

/** Domains grouped by how much weight a value from them may carry. */
const OFFICIAL = ['gov.om', 'apsr.om', 'nama.om', 'opaz.gov.om', 'madayn.om', 'cbo.gov.om', 'ncsi.gov.om', 'worldbank.org', 'imf.org', 'iea.org', 'irena.org', 'fao.org', 'unido.org', 'un.org', 'unctad.org', 'oecd.org', 'usgs.gov', 'eia.gov', 'epa.gov', 'energy.gov', 'nrel.gov', 'europa.eu', 'gov.in', 'nic.in', 'gov.uk', 'wto.org', 'comtrade.un.org', 'trademap.org', 'intracen.org'];
const PEER = ['doi.org', 'sciencedirect.com', 'elsevier.com', 'springer.com', 'link.springer.com', 'nature.com', 'wiley.com', 'onlinelibrary.wiley.com', 'acs.org', 'pubs.acs.org', 'rsc.org', 'tandfonline.com', 'mdpi.com', 'frontiersin.org', 'ieee.org', 'aiche.org', 'icheme.org', 'iopscience.iop.org', 'cambridge.org', 'oup.com', 'sagepub.com', 'ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov', 'researchgate.net', 'scholar.archive.org', 'arxiv.org', 'osti.gov', 'squ.edu.om'];
const INDUSTRY = ['icis.com', 'argusmedia.com', 'crugroup.com', 'bcinsight.crugroup.com', 'spglobal.com', 'platts.com', 'intratec.us', 'chemanalyst.com', 'imarcgroup.com', 'procurementresource.com', 'niir.org', 'entrepreneurindia.co', 'eiriindia.org', 'mordorintelligence.com', 'grandviewresearch.com', 'expertmarketresearch.com', 'chemengonline.com', 'hydrocarbonprocessing.com', 'kpler.com', 'fertilizerdaily.com', 'agropages.com', 'syngenta.com', 'basf.com', 'bayer.com', 'upl-ltd.com', 'coromandel.biz', 'pwc.com', 'deloitte.com', 'ey.com', 'kpmg.com', 'omanobserver.om', 'timesofoman.com', 'muscatdaily.com', 'zawya.com', 'meed.com', 'reuters.com', 'bloomberg.com'];
const REFERENCE = ['wikipedia.org', 'britannica.com', 'ullmanns', 'chemicalbook.com', 'pubchem.ncbi.nlm.nih.gov', 'statista.com', 'oec.world', 'tradingeconomics.com', 'indexmundi.com'];

const ends = (host: string, list: string[]) => list.some((d) => host === d || host.endsWith('.' + d));

export function hostOf(url: string): string {
  try {
    return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/** Trust tier of a web address. Government (.gov / .gov.xx / .edu) counts as official or peer-reviewed. */
export function tierOf(url: string): SourceTier {
  const h = hostOf(url);
  if (!h) return 'other';
  if (ends(h, OFFICIAL) || /(^|\.)gov(\.[a-z]{2})?$/.test(h) || /\.int$/.test(h)) return 'official';
  if (ends(h, PEER) || /(^|\.)(edu|ac)(\.[a-z]{2})?$/.test(h)) return 'peer-reviewed';
  if (ends(h, INDUSTRY)) return 'industry';
  if (ends(h, REFERENCE)) return 'reference';
  return 'other';
}

export const TIER_LABEL: Record<SourceTier, string> = {
  official: 'Official / international agency',
  'peer-reviewed': 'Peer-reviewed / academic',
  industry: 'Industry or market research',
  reference: 'Reference work',
  other: 'Other website – check before use',
};

const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

/** Crossref works search (journal articles, reports, book chapters, proceedings). */
export async function searchCrossref(query: string, rows = 8, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<WebDoc[]> {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${rows}&select=DOI,title,container-title,publisher,issued,abstract,type,URL&filter=type:journal-article,type:report,type:book-chapter,type:proceedings-article`;
  const r = await fetcher(url, { signal });
  if (!r.ok) throw new Error(`Crossref ${r.status}`);
  const j = await r.json();
  const items: any[] = j?.message?.items ?? [];
  return items
    .filter((x) => x?.DOI && Array.isArray(x.title) && x.title[0])
    .map((x) => ({
      title: strip(String(x.title[0])).slice(0, 300),
      url: `https://doi.org/${x.DOI}`,
      publisher: strip(String((x['container-title'] && x['container-title'][0]) || x.publisher || 'Crossref')).slice(0, 160),
      year: Number(x.issued?.['date-parts']?.[0]?.[0]) || null,
      snippet: strip(String(x.abstract ?? '')).slice(0, 1500),
      via: 'crossref' as const,
      tier: 'peer-reviewed' as const,
    }));
}

/** Wikipedia full-text search with plain-text intro extracts. */
export async function searchWikipedia(query: string, limit = 3, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<WebDoc[]> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit}&prop=extracts|info&exintro=1&explaintext=1&exchars=1200&inprop=url`;
  const r = await fetcher(url, { signal });
  if (!r.ok) throw new Error(`Wikipedia ${r.status}`);
  const j = await r.json();
  const pages: any[] = Object.values(j?.query?.pages ?? {});
  return pages
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .filter((p) => p?.title && p?.fullurl)
    .map((p) => ({ title: String(p.title), url: String(p.fullurl), publisher: 'Wikipedia', year: p.touched ? Number(String(p.touched).slice(0, 4)) : null, snippet: String(p.extract ?? '').slice(0, 1500), via: 'wikipedia' as const, tier: 'reference' as const }));
}

/** Words that make a search about the economics of making the product, not about the product's chemistry. */
export function researchQueries(product: string): { literature: string[]; encyclopedia: string } {
  const p = product.replace(/\s+/g, ' ').trim().slice(0, 120);
  return {
    literature: [`${p} production plant`, `${p} manufacturing process economics`, `${p} techno-economic feasibility`],
    encyclopedia: p,
  };
}

/** Run every keyless search in parallel and de-duplicate. Failures are reported, not hidden. */
export async function keylessSearch(product: string, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<{ docs: WebDoc[]; errors: string[] }> {
  const q = researchQueries(product);
  const jobs: Promise<WebDoc[]>[] = [...q.literature.map((s) => searchCrossref(s, 6, signal, fetcher)), searchWikipedia(q.encyclopedia, 3, signal, fetcher)];
  const out = await Promise.allSettled(jobs);
  const errors: string[] = [];
  const seen = new Set<string>();
  const docs: WebDoc[] = [];
  for (const o of out) {
    if (o.status === 'rejected') {
      errors.push(String((o.reason as Error)?.message ?? o.reason));
      continue;
    }
    for (const d of o.value) {
      const k = d.url.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      docs.push(d);
    }
  }
  // Keep the results that mention the product's own words first.
  const words = product.toLowerCase().split(/[^a-z0-9%]+/).filter((w) => w.length > 2);
  const score = (d: WebDoc) => words.filter((w) => (d.title + ' ' + d.snippet).toLowerCase().includes(w)).length;
  docs.sort((a, b) => score(b) - score(a));
  return { docs: docs.slice(0, 16), errors };
}
