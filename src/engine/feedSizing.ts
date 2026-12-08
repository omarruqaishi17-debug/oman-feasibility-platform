// Size a plant from the raw material the customer has, instead of from the product capacity.
// The model consumes capacity × utilisation × share sold × qty-per-unit of each raw material at steady
// state, so design capacity = feed per year ÷ (qty per unit × utilisation × share sold). That makes the
// model's steady-state raw-material use equal to the customer's supply exactly.
export interface FeedRm { name: string; qtyPerUnit: number; unit: string }
export interface FeedSizing {
  capacity: number;
  rm: FeedRm;
  feedPerYear: number;
  productPerYear: number; // sold output at steady state
  warnings: string[];
}

/** The raw material that dominates the mass balance (largest quantity per unit, ties broken by cost). */
export function mainRawMaterialIndex(rms: (FeedRm & { price?: number })[]): number {
  let best = -1;
  rms.forEach((r, k) => {
    if (!(r.qtyPerUnit > 0)) return;
    if (best < 0) return void (best = k);
    const b = rms[best];
    if (r.qtyPerUnit > b.qtyPerUnit || (r.qtyPerUnit === b.qtyPerUnit && (r.price ?? 0) > (b.price ?? 0))) best = k;
  });
  return best;
}

export function capacityFromFeed(o: { feedPerYear: number; rm: FeedRm; utilisation: number; salesFraction: number; range: [number, number]; unit: string }): FeedSizing {
  const warnings: string[] = [];
  const load = Math.max(1e-6, o.utilisation * o.salesFraction);
  const capacity = o.rm.qtyPerUnit > 0 && o.feedPerYear > 0 ? o.feedPerYear / (o.rm.qtyPerUnit * load) : 0;
  if (!(o.rm.qtyPerUnit > 0)) warnings.push(`${o.rm.name} has no consumption per ${o.unit}, so it cannot size the plant.`);
  if (!(o.feedPerYear > 0)) warnings.push('Enter the quantity of raw material available per year.');
  if (capacity > 0 && capacity < o.range[0]) warnings.push(`This gives ${Math.round(capacity).toLocaleString('en-US')} ${o.unit}/yr, below the usual range for this industry (${o.range[0].toLocaleString('en-US')}–${o.range[1].toLocaleString('en-US')}). Unit costs will be high; check the economics.`);
  if (capacity > o.range[1]) warnings.push(`This gives ${Math.round(capacity).toLocaleString('en-US')} ${o.unit}/yr, above the usual range for this industry (up to ${o.range[1].toLocaleString('en-US')}). The cost basis is extrapolated – consider several production lines.`);
  return { capacity, rm: o.rm, feedPerYear: o.feedPerYear, productPerYear: capacity * load, warnings };
}

/** Operating days per year implied by annual operating hours (same rule as the project form: 8-hour shifts). */
export function operatingDays(hours: number): number {
  const shifts = hours >= 6500 ? 3 : hours >= 4000 ? 2 : 1;
  return Math.round(hours / (shifts * 8));
}
