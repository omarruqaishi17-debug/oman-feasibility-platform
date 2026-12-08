// Item-by-item delivered equipment cost with a cost–capacity exponent per equipment type:
//   C_i(Q) = share_i × E_ref × (Q/Q_ref)^n_i     (Williams' power law, C2 = C1 (S2/S1)^n)
// Exponents: R. Smith, Chemical Process Design and Integration (Wiley 2005), Table 2.1, where the table
// has the equipment type; otherwise the six-tenths rule (Peters, Timmerhaus & West 2003), which Kingsbury
// et al. (AusIMM 2012) found holds for equipment sized on mass flow or power. Modular items (identical
// units added in parallel) scale linearly; instruments, labs and software are largely fixed.
import { EQUIPMENT_SPLIT, type EqType } from '../data/equipmentSplit';
import type { Template } from '../data/templates';

export interface EqTypeInfo { n: number; label: string; basis: string; sources: string[] }
export const EQUIPMENT_TYPES: Record<EqType, EqTypeInfo> = {
  pump: { n: 0.55, label: 'Centrifugal pump', basis: 'Smith 2005 Table 2.1: large centrifugal pump incl. motor, power 4–700 kW, n = 0.55', sources: ['smith2005'] },
  compressor: { n: 0.46, label: 'Compressor', basis: 'Smith 2005 Table 2.1: compressor incl. motor, power 250–10,000 kW, n = 0.46', sources: ['smith2005'] },
  bigcompressor: { n: 0.6, label: 'Large compressor (turbine-driven)', basis: 'Six-tenths rule, n = 0.6: large turbine-driven compressors are above the 250–10,000 kW range of the Smith 2005 compressor correlation (n = 0.46), so it is not extrapolated', sources: ['peters2003', 'smith2005'] },
  fan: { n: 0.76, label: 'Fan / blower', basis: 'Smith 2005 Table 2.1: fan incl. motor, power 50–200 kW, n = 0.76', sources: ['smith2005'] },
  hx: { n: 0.68, label: 'Heat exchanger', basis: 'Smith 2005 Table 2.1: shell-and-tube exchanger, area 80–4,000 m², n = 0.68', sources: ['smith2005'] },
  boiler: { n: 0.81, label: 'Steam boiler', basis: 'Smith 2005 Table 2.1: field-erected water-tube boiler, 10–800 t/h steam, n = 0.81', sources: ['smith2005'] },
  tank: { n: 0.53, label: 'Storage tank', basis: 'Smith 2005 Table 2.1: large atmospheric storage tank, 5–200 m³, n = 0.53', sources: ['smith2005'] },
  silo: { n: 0.7, label: 'Silo / bin', basis: 'Smith 2005 Table 2.1: silo, 60–150 m³, n = 0.70', sources: ['smith2005'] },
  reactor: { n: 0.45, label: 'Agitated vessel', basis: 'Smith 2005 Table 2.1: agitated reactor, 1–50 m³, n = 0.45', sources: ['smith2005'] },
  dryer: { n: 0.65, label: 'Dryer', basis: 'Smith 2005 Table 2.1: dryer, 700–3,000 kg water/h evaporated, n = 0.65', sources: ['smith2005'] },
  coolingtower: { n: 0.63, label: 'Cooling tower', basis: 'Smith 2005 Table 2.1: forced-draft cooling tower, n = 0.63', sources: ['smith2005'] },
  six: { n: 0.6, label: 'Process equipment', basis: 'Six-tenths rule, n = 0.6 (Peters et al. 2003; Kingsbury et al. 2012: holds for equipment sized on mass flow or power). No type-specific value in Smith 2005', sources: ['peters2003', 'kingsbury2012'] },
  modular: { n: 1.0, label: 'Modular units', basis: 'Identical units added in parallel (modules, lines, wells, houses, vehicles, floor area): cost grows in proportion, n = 1.0', sources: ['eng_estimate'] },
  electrolyser: { n: 0.9, label: 'Electrolyser', basis: 'Stacks are modular (n ≈ 1) and only the balance of plant gains from scale: n = 0.9 (engineering estimate)', sources: ['eng_estimate'] },
  fixed: { n: 0.3, label: 'Largely fixed', basis: 'Instruments, laboratory, software, control systems and jetties change little with capacity: n = 0.3 (engineering estimate)', sources: ['eng_estimate'] },
};

/** Type for an equipment name when the archetype has no split (AI or user products): keyword rules. */
export function guessType(name: string): EqType {
  const s = name.toLowerCase();
  if (/electroly/.test(s)) return 'electrolyser';
  if (/compressor/.test(s)) return 'compressor';
  if (/pump/.test(s)) return 'pump';
  if (/fan|blower/.test(s)) return 'fan';
  if (/exchanger|cooler|condens|economi/.test(s)) return 'hx';
  if (/boiler/.test(s)) return 'boiler';
  if (/silo|bin\b|bins\b|hopper/.test(s)) return 'silo';
  if (/tank|storage/.test(s)) return 'tank';
  if (/mixer|agitat|premix|reactor/.test(s)) return 'reactor';
  if (/dryer|drier|spray/.test(s)) return 'dryer';
  if (/cooling tower/.test(s)) return 'coolingtower';
  if (/lab|scada|software|pos\b|licen|signage|wms/.test(s)) return 'fixed';
  if (/forklift|truck|vehicle|laptop|module|furniture|fit-out|house|racking/.test(s)) return 'modular';
  return 'six';
}

export interface EqLine { name: string; type: EqType; n: number; qty: number; share: number; cost: number; local: boolean; basis: string }

/** Delivered cost of each item at capacity ratio Q/Q_ref (with parallel trains above the largest train). */
export function scaledEquipment(t: Template, ratio: number, trains = 1): { lines: EqLine[]; total: number; fromSplit: boolean } {
  const names = t.equipmentList.length ? t.equipmentList : ['Main equipment package'];
  const split = EQUIPMENT_SPLIT[t.id];
  const fromSplit = !!split && split.length === names.length;
  const specs = fromSplit ? split! : names.map((nm) => [100 / names.length, guessType(nm)] as const);
  const lines = names.map((name, k) => {
    const [share, type, qty = 1, local = 0] = specs[k] as [number, EqType, number?, (0 | 1)?];
    const info = EQUIPMENT_TYPES[type];
    const f = trains > 1 ? Math.pow(trains, 0.95) * Math.pow(ratio / trains, info.n) : Math.pow(ratio, info.n);
    const cost = (share / 100) * t.equipmentCostRef * f;
    return { name, type, n: info.n, qty, share, cost, local: !!local, basis: info.basis };
  });
  return { lines, total: lines.reduce((s, l) => s + l.cost, 0), fromSplit };
}
