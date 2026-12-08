// Sizing from raw material and the Omani-market validity check.
import { describe, expect, test } from 'vitest';
import { calciumCarbonateCase, demoCase } from '../src/data/demo';
import { showcaseAmmonia } from '../src/data/showcase';
import { findTemplate } from '../src/data/templates';
import { buildInputs } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';
import { capacityFromFeed, mainRawMaterialIndex, operatingDays } from '../src/engine/feedSizing';
import { runModel } from '../src/engine/model';
import { omanMarketFit } from '../src/engine/omanFit';

describe('size the plant from the raw material available', () => {
  test('model consumes exactly the stated supply at steady state', () => {
    const t = findTemplate('calcium_carbonate')!;
    const rm = t.rawMaterials[mainRawMaterialIndex(t.rawMaterials)];
    const fs = capacityFromFeed({ feedPerYear: 103_000, rm, utilisation: t.utilisation, salesFraction: t.salesFraction, range: t.capacityRange, unit: t.unit });
    const spec = { ...calciumCarbonateCase(), capacity: fs.capacity, feedBasis: { rmName: rm.name, perYear: 103_000 } };
    const r = runModel(buildInputs(spec).inputs);
    const i = r.inputs;
    expect(i.capacity * i.utilisation * i.salesFraction * i.rawMaterials[0].qtyPerUnit).toBeCloseTo(103_000, 0);
    const line = r.opex.variable.find((v) => v.key.startsWith('rm:'))!;
    expect(line.annual / line.perUnit * rm.qtyPerUnit).toBeCloseTo(103_000, 0);
  });

  test('picks the dominant raw material and warns outside the industry range', () => {
    const t = findTemplate('sulphur_wdg')!;
    expect(t.rawMaterials[mainRawMaterialIndex(t.rawMaterials)].name).toMatch(/Sulphur technical/);
    const fs = capacityFromFeed({ feedPerYear: 50, rm: t.rawMaterials[0], utilisation: 0.75, salesFraction: 0.85, range: t.capacityRange, unit: 't' });
    expect(fs.warnings.join(' ')).toMatch(/below the usual range/);
    expect(mainRawMaterialIndex([])).toBe(-1);
    expect(operatingDays(7200)).toBe(300);
    expect(operatingDays(2400)).toBe(300);
  });
});

describe('validity for the Omani market', () => {
  test('calcium carbonate in Sohar is valid; Salalah selling to Muscat is not, because of freight', () => {
    const ok = omanMarketFit(analyse(calciumCarbonateCase(), 200));
    expect(ok.verdict).not.toBe('not_valid');
    expect(ok.criteria.find((c) => c.key === 'demand')!.reason).toMatch(/220,000/);
    const bad = omanMarketFit(analyse({ ...calciumCarbonateCase(), locationId: 'salalah_fz' }, 200));
    expect(bad.verdict).toBe('not_valid');
    expect(bad.criteria.find((c) => c.key === 'location')!.status).toBe('fail');
  });

  test('loss-making green ammonia case is not valid; every criterion carries a reason', () => {
    const f = omanMarketFit(analyse(showcaseAmmonia(), 200));
    expect(f.verdict).toBe('not_valid');
    for (const c of omanMarketFit(analyse(demoCase(), 200)).criteria) expect(c.reason.length).toBeGreaterThan(30);
  });
});
