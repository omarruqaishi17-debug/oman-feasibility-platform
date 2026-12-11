// Raw material availability per location: is each purchased raw material (and natural-gas feed) produced
// close to the site, elsewhere in Oman, or not found among Omani producers (assume imported)?
// Producers come from src/data/materials.json (cited, mostly USGS Minerals Yearbook 2020–21). Distances are
// great-circle × 1.25, the same road-distance convention as the location database.
import matJson from '../data/materials.json';
import type { Location } from '../data/db';
import type { ModelInputs } from './types';

export interface Producer { id: string; material: string; keywords: string[]; producer: string; site: string; lat: number; lon: number; capacity: string; capTpy?: number; sources: string[] }
export const PRODUCERS: Producer[] = (matJson as { producers: Producer[] }).producers;

export type SupplyLevel = 'local' | 'region' | 'oman' | 'import';
export const LEVEL: Record<SupplyLevel, { label: string; score: number; hint: string }> = {
  local: { label: 'Near the site', score: 100, hint: 'Produced within about 60 km by road' },
  region: { label: 'In the region', score: 70, hint: 'Produced within about 60–300 km by road' },
  oman: { label: 'Elsewhere in Oman', score: 40, hint: 'Produced in Oman but more than 300 km away' },
  import: { label: 'Imported', score: 10, hint: 'No Omani producer found in the cited sources: assume it is imported' },
};
export const LOCAL_KM = 60;
export const REGION_KM = 300;

export function roadKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))) * 1.25;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Producers whose keywords appear (as whole words) in the material name. */
export function producersFor(name: string): Producer[] {
  const n = name.toLowerCase();
  return PRODUCERS.filter((p) => p.keywords.some((k) => new RegExp(`(^|[^a-z])${esc(k)}([^a-z]|$)`).test(n)));
}

export interface MaterialSupply {
  name: string;
  annualCost: number; // OMR/yr at steady state (weight in the score)
  share: number; // of the raw-material + gas-feed bill
  level: SupplyLevel;
  auto: SupplyLevel; // level from the database, before any user choice
  user: boolean; // the user set the level
  nearest?: { p: Producer; km: number };
  producers: number;
  needTpy?: number; // your need, t/yr (materials bought in tonnes)
  regionCapTpy?: number; // published capacity of producers within REGION_KM
  regionUnknown?: boolean; // some producers in the region publish no capacity
  coverage?: number; // regionCapTpy / needTpy (capped at 1) when every regional capacity is known
}

export interface SupplyResult { items: MaterialSupply[]; score: number | null /* null = no purchased raw material */ }

/** Material list for a project: purchased raw materials, plus natural gas when the process uses it as feed/fuel. */
export function projectMaterials(i: ModelInputs): { name: string; annualCost: number; gas?: boolean; tpy?: number }[] {
  const prod = i.capacity * i.utilisation * i.salesFraction;
  const list: { name: string; annualCost: number; gas?: boolean; tpy?: number }[] = i.rawMaterials
    .filter((r) => r.qtyPerUnit > 0 && r.price > 0 && !/^per\b/.test(r.unit))
    .map((r) => ({ name: r.name, annualCost: r.qtyPerUnit * r.price * prod, tpy: r.unit === 't' ? r.qtyPerUnit * prod : undefined }));
  // "per t" style lines (catalysts, additives, nutrients) are small consumables; keep them with a cost weight too.
  for (const r of i.rawMaterials) if (/^per\b/.test(r.unit) && r.qtyPerUnit * r.price > 0) list.push({ name: r.name, annualCost: r.qtyPerUnit * r.price * prod });
  if (i.gasMMBtuPerUnit > 0 && i.gasSupply !== 'diesel') list.push({ name: 'Natural gas (feed and fuel)', annualCost: i.gasMMBtuPerUnit * i.gasPriceUsd * 0.3845 * prod, gas: true });
  return list;
}

export function rawSupply(i: ModelInputs, loc: Location, overrides?: Record<string, SupplyLevel>): SupplyResult {
  const mats = projectMaterials(i);
  const total = mats.reduce((s, m) => s + m.annualCost, 0);
  if (!mats.length || total <= 0) return { items: [], score: null };
  const items: MaterialSupply[] = mats.map((m) => {
    let auto: SupplyLevel = 'import';
    let nearest: MaterialSupply['nearest'];
    let n = 0;
    let regionCap: number | undefined;
    let regionUnknown: boolean | undefined;
    let coverage: number | undefined;
    if (m.gas) {
      auto = loc.gas ? 'local' : 'import';
    } else {
      const ps = producersFor(m.name);
      n = ps.length;
      for (const p of ps) {
        const km = roadKm(loc, p);
        if (!nearest || km < nearest.km) nearest = { p, km };
      }
      if (nearest) auto = nearest.km <= LOCAL_KM ? 'local' : nearest.km <= REGION_KM ? 'region' : 'oman';
      if (m.tpy && nearest && nearest.km <= REGION_KM) {
        const reg = ps.filter((p) => roadKm(loc, p) <= REGION_KM);
        regionCap = reg.reduce((t, p) => t + (p.capTpy ?? 0), 0);
        regionUnknown = reg.some((p) => p.capTpy === undefined);
        if (!regionUnknown) coverage = Math.min(1, regionCap / m.tpy);
      }
    }
    const o = overrides?.[m.name];
    return { name: m.name, annualCost: m.annualCost, share: m.annualCost / total, level: o ?? auto, auto, user: !!o, nearest, producers: n, needTpy: m.tpy, regionCapTpy: regionCap, regionUnknown, coverage };
  });
  // A nearby producer that is too small for the plant only counts for the share of the need it can cover; the
  // rest is valued as imported. Not applied when the customer set the level, or when a capacity is not published.
  const levelScore = (x: MaterialSupply) => (x.user || x.coverage === undefined ? LEVEL[x.level].score : x.coverage * LEVEL[x.level].score + (1 - x.coverage) * LEVEL.import.score);
  const score = items.reduce((s, x) => s + x.share * levelScore(x), 0);
  return { items, score };
}
