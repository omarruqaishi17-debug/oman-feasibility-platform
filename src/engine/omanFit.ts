// "Is this business valid for the Omani market?" – a transparent checklist on top of the model result.
// Each criterion states what was checked, the numbers and the reason. Decision support only.
import { LOCATIONS, val } from '../data/db';
import type { FullAnalysis } from './engineering';

export type FitStatus = 'pass' | 'warn' | 'fail' | 'check';
export interface FitCriterion { key: string; title: string; status: FitStatus; reason: string }

/** Short plain-language problem statement per criterion, used in the verdict summary. */
const ISSUE: Record<string, string> = {
  economics: 'the return is below what investors and lenders require in Oman',
  price: 'the minimum selling price is too close to (or above) the market/import price',
  feedstock: 'most raw materials must be imported',
  demand: 'the plant is large compared with Omani demand, so exports are needed',
  location: 'freight to the customers takes a large share of sales',
  risk: 'the result is fragile when prices and costs move',
};
export interface OmanFit { verdict: 'valid' | 'conditional' | 'not_valid'; headline: string; summary: string; criteria: FitCriterion[] }

const n0 = (v: number) => Math.round(v).toLocaleString('en-US');
const n2 = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;

export function omanMarketFit(a: FullAnalysis): OmanFit {
  const { result: r, built: b } = a;
  const k = r.kpis;
  const i = r.inputs;
  const t = b.template;
  const loc = b.location;
  const c: FitCriterion[] = [];

  // 1. Economics under Omani costs, taxes and finance.
  const irrOk = k.irr !== null && k.irr > k.wacc;
  c.push({
    key: 'economics', title: 'Profitable with Omani costs, tax and finance',
    status: k.npv > 0 && irrOk ? 'pass' : k.npv > 0 || (k.irr !== null && k.irr > k.wacc * 0.8) ? 'warn' : 'fail',
    reason: `NPV OMR ${n0(k.npv)}; IRR ${k.irr === null ? 'not defined' : pc1(k.irr)} against a ${pc1(k.wacc)} minimum return (WACC), with ${loc.name} land, utility tariffs and the ${pc(i.citRate)} Omani corporate tax${i.taxHolidayYears ? ` (after a ${i.taxHolidayYears}-year holiday)` : ''}.`,
  });

  // 2. Price competitiveness against the market or import price.
  const price = i.price;
  if (k.msp !== null && price > 0) {
    const head = (price - k.msp) / price;
    c.push({
      key: 'price', title: 'Competitive against the market / import price',
      status: head >= 0.1 ? 'pass' : head >= 0 ? 'warn' : 'fail',
      reason: `Minimum selling price OMR ${n2(k.msp)}/${i.unit} vs the ${t.priceKind} price OMR ${n2(price)}/${i.unit} – ${head >= 0 ? `${pc(head)} headroom` : `${pc(-head)} above what buyers pay`}. ${head < 0.1 ? 'Imports or competitors can undercut it.' : 'There is room to compete with imports.'}`,
    });
  }

  // 3. Raw materials available in Oman.
  const rmCost = i.rawMaterials.map((m) => m.qtyPerUnit * m.price);
  const tot = rmCost.reduce((s, v) => s + v, 0);
  if (tot > 0) {
    const imported = i.rawMaterials.reduce((s, m, j) => s + rmCost[j] * (m.importedShare ?? 0), 0) / tot;
    const local = i.rawMaterials.filter((m) => (m.importedShare ?? 0) < 0.5).map((m) => m.name.split(/[(,]/)[0].trim());
    c.push({
      key: 'feedstock', title: 'Raw materials available in Oman',
      status: imported <= 0.5 ? 'pass' : 'warn',
      reason: imported <= 0.5
        ? `${pc(1 - imported)} of raw-material cost is sourced in Oman${local.length ? ` (${local.slice(0, 3).join(', ')})` : ''}, which protects against freight and customs.`
        : `${pc(imported)} of raw-material cost is imported: exposed to shipping costs, FX and GCC customs (5%${loc.customsExempt ? ', exempt in this zone' : ''}). Secure long-term supply contracts.`,
    });
  } else c.push({ key: 'feedstock', title: 'Raw materials available in Oman', status: 'pass', reason: 'No purchased raw material – the business does not depend on imported feedstock.' });

  // 4. Size of the Omani market.
  const sold = i.capacity * i.utilisation * i.salesFraction;
  if (t.omanDemand) {
    const share = sold / t.omanDemand.value;
    c.push({
      key: 'demand', title: 'Fits the size of the Omani market',
      status: share <= 0.35 || t.market === 'export' ? 'pass' : share <= 1 ? 'warn' : 'fail',
      reason: `Sales of ${n0(sold)} ${i.unit}/yr are ${pc(share)} of Omani demand (${n0(t.omanDemand.value)} ${i.unit}/yr, ${t.omanDemand.note}). ${share > 0.35 ? 'Part of the output must be exported or must replace imports.' : 'The home market can absorb it.'}`,
    });
  } else {
    c.push({
      key: 'demand', title: 'Fits the size of the Omani market',
      status: t.market === 'export' ? 'pass' : 'check',
      reason: t.market === 'export'
        ? `Export-oriented product (${loc.port}, ${loc.portKm} km): Oman's demand does not limit the size. ${t.marketNotes.demand}`
        : `No published Omani demand figure for this product – confirm with buyer letters of intent or an offtake agreement. ${t.marketNotes.demand}`,
    });
  }

  // 5. Location and logistics.
  const tr = r.opex.variable.find((v) => v.key === 'transport');
  const trShare = tr && r.kpis.revenue > 0 ? tr.annual / r.kpis.revenue : 0;
  const usual = t.preferredLocations.includes(loc.id);
  c.push({
    key: 'location', title: 'Location and logistics suit the business',
    status: trShare > 0.2 ? 'fail' : trShare > 0.1 || !usual ? 'warn' : 'pass',
    reason: `${loc.name}${usual ? ' is one of the usual locations for this industry' : ` is not a usual location for this industry (usual: ${t.preferredLocations.map((id) => LOCATIONS.find((l) => l.id === id)?.name ?? id).join(', ')})`}. Freight to the market is ${tr ? `${i.transportKmToMarket} km, ${pc(trShare)} of sales` : 'not significant'}.${trShare > 0.1 ? ' Freight eats a large part of the margin – move closer to the customers or sell through the nearest port.' : ''}`,
  });

  // 6. Risk.
  const p = a.mc.probPositive;
  c.push({
    key: 'risk', title: 'Survives price and cost uncertainty',
    status: p >= 0.7 ? 'pass' : p >= 0.5 ? 'warn' : 'fail',
    reason: `${pc(p)} of Monte Carlo runs (price, costs and investment varied) give a positive NPV.`,
  });

  // 7. Workforce and permits (always a check – rules depend on the sector licence).
  const heads = i.labour.reduce((s, l) => s + l.count, 0);
  const om = i.labour.filter((l) => l.omani).reduce((s, l) => s + l.count, 0);
  c.push({
    key: 'rules', title: 'Omanisation and permits',
    status: 'check',
    reason: `${n0(om)} of ${n0(heads)} staff (${pc(heads ? om / heads : 0)}) are Omani in the staffing plan; confirm the sector Omanisation percentage with the Ministry of Labour (missing it doubles work-permit fees, Ministerial Decision 602/2025; base fee OMR ${n0(val('permit.cat1'))} per senior expat permit). ${t.hazardous ? 'Hazardous materials: Environment Authority permit and Civil Defence approval needed before construction.' : 'Environmental permit from the Environment Authority.'}`,
  });

  const fails = c.filter((x) => x.status === 'fail');
  const warns = c.filter((x) => x.status === 'warn');
  const core = fails.some((x) => x.key === 'economics' || x.key === 'price');
  const verdict: OmanFit['verdict'] = core || fails.length >= 2 ? 'not_valid' : fails.length || warns.length >= 2 ? 'conditional' : 'valid';
  const headline = verdict === 'valid' ? 'Valid for the Omani market' : verdict === 'conditional' ? 'Valid for the Omani market, with conditions' : 'Not valid for the Omani market under the current assumptions';
  const issues = [...fails, ...warns].map((x) => ISSUE[x.key] ?? x.title.toLowerCase());
  const summary = verdict === 'valid'
    ? `It is profitable with Omani costs and taxes, competitive on price and suited to ${loc.name}.${warns.length ? ` Watch out: ${issues.join('; ')}.` : ''}`
    : verdict === 'conditional'
      ? `It can work in Oman if these points are solved: ${issues.join('; ')}.`
      : `Main reasons: ${issues.join('; ')}. Change the assumptions (price, size, location, financing) and check again.`;
  return { verdict, headline, summary, criteria: c };
}
