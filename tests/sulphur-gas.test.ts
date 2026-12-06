// Sulphuric acid case, natural-gas raw-material conversions and the build-period cash flow.
import { describe, expect, test } from 'vitest';
import { DB_VERSION, val } from '../src/data/db';
import { classifyByKeywords, findTemplate } from '../src/data/templates';
import { newSpec } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';
import { gasDetails, gasPriceFor } from '../src/engine/gas';

const run = (templateId: string, extra: Record<string, unknown> = {}) => analyse({ ...newSpec({ idea: templateId, templateId, name: templateId, capacity: null, budget: null, locationId: 'sohar_fz', dbVersion: DB_VERSION }), ...extra } as any, 10);

describe('sulphuric acid from sulphur', () => {
  test.each([['Sulphuric acid plant from sulphur in Sohar'], ['sulfuric acid factory'], ['مصنع حمض الكبريتيك']])('“%s” is recognised', (idea) => {
    expect(classifyByKeywords(idea)[0]?.template.id).toBe('sulphuric_acid');
  });
  test('prices come from the cited database', () => {
    const t = findTemplate('sulphuric_acid')!;
    expect(t.rawMaterials[0].price).toBeCloseTo(val('commodity.sulphur_me') * val('fx.usd_omr'), 1);
    expect(t.price).toBeCloseTo(val('commodity.h2so4') * val('fx.usd_omr'), 1);
    expect(t.rawMaterials[0].qtyPerUnit).toBeGreaterThanOrEqual(32.07 / 98.08);
  });
  test('installed cost per t/d sits between the India and Ma’aden anchors', () => {
    const t = findTemplate('sulphuric_acid')!;
    const tpd = t.capacityRef / 330;
    const usdPerTpd = t.equipmentCostRef / val('fx.usd_omr') / tpd;
    expect(usdPerTpd).toBeGreaterThan(31_000);
    expect(usdPerTpd).toBeLessThan(50_500);
    const a = run('sulphuric_acid');
    const fciUsd = a.result.kpis.fci / val('fx.usd_omr');
    expect(fciUsd / 1e6).toBeGreaterThan(55);
    expect(fciUsd / 1e6).toBeLessThan(90);
  });
  test('builds over 2 years with an S-curve, cash position dips gradually', () => {
    const a = run('sulphuric_acid');
    const build = a.result.rows.filter((r) => r.phase === 'construction');
    expect(build.length).toBe(2);
    expect(build[0].capex).toBeLessThan(build[1].capex);
    expect(build[0].cumulativeFcff).toBeLessThan(0);
    expect(build[1].cumulativeFcff).toBeLessThan(build[0].cumulativeFcff);
  });
});

describe('natural gas as a raw material', () => {
  test('LPG price converts the Aramco CP to USD/MMBtu', () => {
    const p = gasPriceFor('lpg');
    expect(p.usd).toBeGreaterThan(13);
    expect(p.usd).toBeLessThan(17);
  });
  test('pipeline gas: tonnes from MMBtu via HHV/LHV and IPCC NCV', () => {
    const a = run('pp_plant');
    const g = gasDetails(a.result.inputs);
    const expected = (g.mmbtuYear * 1.055056) / val('fuel.gcv_ncv_gas') / val('fuel.ncv_natural_gas');
    expect(g.tonnesYear).toBeCloseTo(expected, 3);
    expect(g.kgPerUnit).toBeGreaterThan(18);
    expect(g.kgPerUnit).toBeLessThan(21);
  });
  test('choosing LNG changes the price used in OPEX', () => {
    const pipe = run('pp_plant');
    const lng = run('pp_plant', { gasSupply: 'lng' });
    expect(lng.result.inputs.gasPriceUsd).toBe(val('commodity.lng_japan'));
    expect(lng.result.opex.variableAnnual).toBeGreaterThan(pipe.result.opex.variableAnnual);
  });
});
