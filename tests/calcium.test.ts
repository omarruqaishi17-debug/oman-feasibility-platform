// Ground calcium carbonate archetype: calibration to the Invest Oman profile and Omani-market checks.
import { describe, expect, test } from 'vitest';
import { DB_VERSION, source, val } from '../src/data/db';
import { classifyByKeywords, findTemplate } from '../src/data/templates';
import { newSpec } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';

const run = (capacity: number, locationId: string) =>
  analyse(newSpec({ idea: 'Calcium carbonate plant', templateId: 'calcium_carbonate', name: 'GCC', capacity, budget: null, locationId, dbVersion: DB_VERSION }), 100);

describe('calcium carbonate (GCC) archetype', () => {
  test('is found by English and Arabic keywords', () => {
    expect(classifyByKeywords('ground calcium carbonate factory')[0]?.template.id).toBe('calcium_carbonate');
    expect(classifyByKeywords('مصنع كربونات الكالسيوم')[0]?.template.id).toBe('calcium_carbonate');
  });

  test('price is the cited Malaysian GCC FOB benchmark converted at the OMR peg', () => {
    const t = findTemplate('calcium_carbonate')!;
    expect(t.price).toBeCloseTo(val('market.gcc_malaysia_fob') * 0.3845, 1);
    for (const id of ['investoman_gcc', 'chemanalyst_caco3_2026', 'niir_gcc_sample', 'usgs_oman_2021']) expect(source(id)).toBeTruthy();
  });

  test('total investment reproduces the Invest Oman profile at 77,000 t/yr (calibration)', () => {
    const tci = run(77_000, 'sohar_ic').result.kpis.tci;
    expect(Math.abs(tci / (val('capex.gcc_investoman') * 1e6) - 1)).toBeLessThan(0.1);
  });

  test('100,000 t/yr in Sohar Industrial Estate: positive NPV, MSP below the benchmark price', () => {
    const k = run(100_000, 'sohar_ic').result.kpis;
    expect(k.npv).toBeGreaterThan(0);
    expect(k.msp!).toBeLessThan(findTemplate('calcium_carbonate')!.price);
    expect(k.irr!).toBeGreaterThan(0.12);
    expect(k.irr!).toBeLessThan(0.35);
  });

  test('Salalah selling to the Muscat market pays ~1,000 km road freight and is not viable', () => {
    expect(run(100_000, 'salalah_fz').result.kpis.npv).toBeLessThan(0);
  });
});

describe('seeded calcium carbonate case', () => {
  test('opens at 100,000 t/yr in Sohar Industrial Estate', async () => {
    const { calciumCarbonateCase } = await import('../src/data/demo');
    const a = analyse(calciumCarbonateCase(), 100);
    expect(a.result.inputs.capacity).toBe(100_000);
    expect(a.built.location.id).toBe('sohar_ic');
  });
});
