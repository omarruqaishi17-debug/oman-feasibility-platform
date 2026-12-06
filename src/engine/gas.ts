// Natural gas / LPG as a feedstock and fuel: supply options, price basis and energy conversions.
// Prices in Oman are quoted per MMBtu on a gross (HHV/GCV) basis; mass and LHV figures use the
// IPCC 2006 default net calorific values (fuel.ncv_*), and the GCV/NCV ratio from the same source.
import { val } from '../data/db';
import type { ModelInputs } from './types';

export type GasSupply = 'pipeline' | 'lng' | 'lpg';

export const GAS_SUPPLY: { id: GasSupply; label: string; short: string; note: string }[] = [
  { id: 'pipeline', label: 'Pipeline natural gas (Oman grid, IGC allocation)', short: 'Pipeline natural gas', note: 'Supplied by Integrated Gas Company under a gas allocation agreement. Price is the latest disclosed industrial contract (IGC–OMIFCO).' },
  { id: 'lng', label: 'Imported LNG (regasified)', short: 'LNG', note: 'World Bank LNG Japan benchmark. Shipping and regasification are not included – add them if you import.' },
  { id: 'lpg', label: 'LPG (propane) – for sites without a gas pipeline', short: 'LPG (propane)', note: 'Saudi Aramco propane contract price (FOB). Freight, storage and distribution are not included.' },
];

export const MJ_PER_MMBTU = 1055.056;
/** HHV/LHV ratios: natural gas from IPCC (NCV ≈ 10% below GCV); LPG ≈ 1.08 (engineering estimate). */
export const gcvNcv = (s: GasSupply | 'diesel') => (s === 'lpg' ? 1.08 : s === 'diesel' ? 1.06 : val('fuel.gcv_ncv_gas'));
export const ncvGJperT = (s: GasSupply | 'diesel') => (s === 'lpg' ? val('fuel.ncv_lpg') : s === 'diesel' ? 43.0 : val('fuel.ncv_natural_gas'));
/** Typical pipeline gas density at 15 °C, 1 atm (engineering estimate, mostly methane). */
export const GAS_DENSITY_KG_SM3 = 0.75;

/** Delivered price in USD per MMBtu (HHV) for each supply option, with its data source. */
export function gasPriceFor(s: GasSupply): { usd: number; dp: string; basis: string } {
  if (s === 'lng') return { usd: val('commodity.lng_japan'), dp: 'commodity.lng_japan', basis: `World Bank LNG Japan USD ${val('commodity.lng_japan')}/MMBtu (Sep 2026); shipping and regasification not included.` };
  if (s === 'lpg') {
    const mmbtuPerT = (ncvGJperT('lpg') * gcvNcv('lpg') * 1000) / MJ_PER_MMBTU;
    const cp = val('fuel.lpg_propane_cp');
    return { usd: cp / mmbtuPerT, dp: 'fuel.lpg_propane_cp', basis: `Aramco propane CP USD ${cp}/t ÷ ${mmbtuPerT.toFixed(1)} MMBtu/t (LHV ${ncvGJperT('lpg')} GJ/t × 1.08 HHV/LHV) = USD ${(cp / mmbtuPerT).toFixed(2)}/MMBtu; freight and storage not included.` };
  }
  return { usd: val('gas.industrial'), dp: 'gas.industrial', basis: `Latest disclosed industrial gas contract price USD ${val('gas.industrial')}/MMBtu (GCV basis).` };
}

export interface GasDetails {
  supply: GasSupply | 'diesel';
  label: string;
  mmbtuPerUnit: number; // HHV
  mmbtuYear: number; // HHV
  gjLhvYear: number;
  lhvMJperKg: number;
  tonnesYear: number;
  kgPerUnit: number;
  sm3PerDay: number | null; // natural gas only
  mmscfd: number | null;
  costOmrYear: number;
  priceUsd: number;
  priceOmrPerT: number;
}

export function gasDetails(i: ModelInputs): GasDetails {
  const supply: GasSupply | 'diesel' = i.gasSupply ?? 'pipeline';
  const prod = i.capacity * i.utilisation * i.salesFraction;
  const mmbtuYear = i.gasMMBtuPerUnit * prod;
  const gjHhv = (mmbtuYear * MJ_PER_MMBTU) / 1000;
  const gjLhv = gjHhv / gcvNcv(supply);
  const ncv = ncvGJperT(supply);
  const tonnes = gjLhv / ncv;
  const isGas = supply === 'pipeline' || supply === 'lng';
  const sm3Day = isGas ? (tonnes * 1000) / GAS_DENSITY_KG_SM3 / 365 : null;
  const mmbtuPerT = (ncv * gcvNcv(supply) * 1000) / MJ_PER_MMBTU;
  return {
    supply,
    label: supply === 'diesel' ? 'Diesel (no gas network at this site)' : GAS_SUPPLY.find((g) => g.id === supply)!.short,
    mmbtuPerUnit: i.gasMMBtuPerUnit,
    mmbtuYear,
    gjLhvYear: gjLhv,
    lhvMJperKg: ncv,
    tonnesYear: tonnes,
    kgPerUnit: prod > 0 ? (tonnes * 1000) / prod : 0,
    sm3PerDay: sm3Day,
    mmscfd: sm3Day === null ? null : sm3Day * 35.3147 / 1e6,
    costOmrYear: mmbtuYear * i.gasPriceUsd * 0.3845,
    priceUsd: i.gasPriceUsd,
    priceOmrPerT: i.gasPriceUsd * mmbtuPerT * 0.3845,
  };
}
