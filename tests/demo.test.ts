import { describe, expect, it } from 'vitest';
import { DEMO_ID, demoCase } from '../src/data/demo';
import { analyse } from '../src/engine/engineering';
import { source } from '../src/data/db';

describe('demo case', () => {
  const s = demoCase();
  const a = analyse(s, 50);
  it('is clearly labelled and exercises every feature', () => {
    expect(s.id).toBe(DEMO_ID);
    expect(s.name).toMatch(/^DEMO/);
    expect(s.notes).toMatch(/Not an investment assessment/);
    expect(s.equipmentEdit!.length).toBeGreaterThanOrEqual(8);
    expect(s.equipmentEdit!.some((e) => !e.imported)).toBe(true);
    expect(a.result.inputs.graceYears).toBe(2);
    expect(a.result.inputs.debtFraction).toBe(0.65);
    expect(a.result.inputs.constructionYears).toBeGreaterThanOrEqual(2);
    expect(a.result.inputs.byProducts[0].price).toBeGreaterThan(0);
    expect(a.scen).toHaveLength(3);
    expect(a.tor.bars.length).toBeGreaterThan(5);
  });
  it('by-product value is cited', () => {
    const o = Object.values(s.overrides)[0];
    expect(o.sources!.length).toBeGreaterThan(0);
    for (const id of o.sources!) expect(source(id), id).toBeTruthy();
  });
  it('gives a positive but risky result worth presenting', () => {
    console.log('demo', a.decision.cls, (a.result.kpis.npv / 1e6).toFixed(1), a.result.kpis.irr, a.result.kpis.tci / 1e6, a.result.kpis.minDscr);
    expect(a.result.kpis.npv).toBeGreaterThan(0);
  });
});
