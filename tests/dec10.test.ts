// Features added 10 Dec 2026: land tenure (lease only in zones), LCOP, raw-material availability,
// customer data upload matching, quotation reader, capacity per day.
import { describe, expect, it } from 'vitest';
import { parseQuotation, omrPer } from '../src/ai/quotation';
import { allDatapoints, LOCATIONS, location } from '../src/data/db';
import { buildInputs, newSpec } from '../src/engine/builder';
import { compareLocations } from '../src/engine/engineering';
import { lcop, runModel } from '../src/engine/model';
import { producersFor, rawSupply } from '../src/engine/rawAvailability';
import { matchUserData, parseCsv, templateCsv, toUnit } from '../src/engine/userData';
import { TEMPLATES } from '../src/data/templates';

describe('land tenure', () => {
  it('every OPAZ zone is lease-only; only the Muscat city location allows buying', () => {
    for (const l of LOCATIONS) expect(l.landTenure.buy).toBe(l.id === 'muscat');
    for (const l of LOCATIONS) expect(l.landTenure.sources.length).toBeGreaterThan(0);
  });
  it('choosing "buy" in a free zone keeps the lease and explains why', () => {
    const s = { ...newSpec({ idea: 'acid', templateId: 'sulphuric_acid', locationId: 'sohar_fz' }), land: { tenure: 'buy' as const, pricePerM2: 50 } };
    const b = buildInputs(s);
    expect(b.inputs.landPurchase).toBe(0);
    expect(b.inputs.landRentPerM2).toBeGreaterThan(0);
    expect(b.notes.join(' ')).toMatch(/cannot be bought/);
  });
  it('buying where allowed adds the land to FCI, removes rent and recovers the land at the end', () => {
    const base = newSpec({ idea: 'café', templateId: 'cafe', locationId: 'muscat' });
    const s = { ...base, land: { tenure: 'buy' as const, pricePerM2: 300 } };
    const b = buildInputs(s);
    expect(b.inputs.landPurchase).toBeCloseTo(b.inputs.landArea * 300, 6);
    expect(b.inputs.landRentPerM2).toBe(0);
    const r = runModel(b.inputs);
    expect(r.capex.land).toBeCloseTo(b.inputs.landPurchase, 6);
    expect(r.rows[r.rows.length - 1].salvage).toBeGreaterThanOrEqual(b.inputs.landPurchase - 1e-6);
  });
});

describe('levelised cost of production', () => {
  it('equals the minimum selling price when there is no tax, no VAT timing and no price-linked cost', () => {
    for (const id of ['sulphuric_acid', 'calcium_carbonate', 'flour_mill', 'methanol_plant']) {
      const b = buildInputs(newSpec({ idea: id, templateId: id }));
      const i = { ...b.inputs, citRate: 0, vatMode: 'zoneZeroRated' as const, marketingPctRevenue: 0 };
      const r = runModel(i);
      expect(r.kpis.lcop).not.toBeNull();
      expect(r.kpis.lcop!).toBeCloseTo(r.kpis.msp!, 4);
    }
  });
  it('parts add up to the LCOP and LCOP is in the KPIs for every archetype', () => {
    for (const t of TEMPLATES) {
      const b = buildInputs(newSpec({ idea: t.id, templateId: t.id }));
      const l = lcop(b.inputs);
      expect(l.value).not.toBeNull();
      expect(l.parts.reduce((s, p) => s + p.perUnit, 0)).toBeCloseTo(l.value!, 6);
      expect(runModel(b.inputs).kpis.lcop).toBeCloseTo(l.value!, 6);
    }
  });
});

describe('raw material availability', () => {
  it('finds cited Omani producers by name', () => {
    expect(producersFor('Sulphur (solid/molten, ≥ 99.5% S)').length).toBeGreaterThan(0);
    expect(producersFor('Propylene (polymer grade)')[0].id).toBe('pp_pe_sohar');
    expect(producersFor('Gypsum').every((p) => p.sources.includes('usgs_oman_2021'))).toBe(true);
    expect(producersFor('Alumina (smelter grade)')).toHaveLength(0); // not aluminium
    expect(producersFor('Milling wheat')).toHaveLength(0);
  });
  it('sulphur is local in Sohar and far in Salalah; user information overrides', () => {
    const i = buildInputs(newSpec({ idea: 'acid', templateId: 'sulphuric_acid' })).inputs;
    const sohar = rawSupply(i, location('sohar_fz'));
    const salalah = rawSupply(i, location('salalah_fz'));
    expect(sohar.items[0].level).toBe('local');
    expect(salalah.items[0].level).toBe('oman');
    expect(sohar.score!).toBeGreaterThan(salalah.score!);
    const mine = rawSupply(i, location('salalah_fz'), { [i.rawMaterials[0].name]: 'local' });
    expect(mine.items[0].user).toBe(true);
    expect(mine.score!).toBeGreaterThan(salalah.score!);
  });
  it('is a criterion of the location comparison', () => {
    const rows = compareLocations(newSpec({ idea: 'gypsum board', templateId: 'cement_plant' }));
    expect(rows.every((r) => typeof r.scores.rawMaterials === 'number')).toBe(true);
    const sal = rows.find((r) => r.loc.id === 'salalah_fz')!;
    const sur = rows.find((r) => r.loc.id === 'sur')!;
    expect(sal.scores.rawMaterials).toBeGreaterThan(sur.scores.rawMaterials);
  });
});

describe('customer data upload', () => {
  const dps = allDatapoints();
  it('reads the filled-in template and converts percentages', () => {
    const csv = templateCsv(dps).replace('tax.cit_standard,', 'tax.cit_standard,');
    const rows = parseCsv(csv.replace(/^﻿/, ''));
    const k = rows.findIndex((r) => r[0] === 'tax.cit_standard');
    rows[k][5] = '12%';
    rows[k][6] = 'Tax ruling 2026';
    const m = matchUserData({ rows }, dps);
    expect(m).toHaveLength(1);
    expect(m[0].dpId).toBe('tax.cit_standard');
    expect(m[0].value).toBeCloseTo(0.12, 9);
    expect(m[0].source).toBe('Tax ruling 2026');
  });
  it('matches free text lines to parameters', () => {
    const m = matchUserData({ text: 'Corporate income tax 12%\nVAT standard rate 5%\nElectricity tariff non-residential commercial 22 baisa/kWh\nrandom line 42' }, dps);
    const get = (id: string) => m.find((x) => x.dpId === id);
    expect(get('tax.cit_standard')!.value).toBeCloseTo(0.12, 9);
    expect(get('tax.vat')!.value).toBeCloseTo(0.05, 9);
    expect(get('elec.nonres')!.value).toBeCloseTo(0.022, 9);
  });
  it('unit conversion', () => {
    expect(toUnit('15 %', { unit: 'fraction', value: 0.15 })!.value).toBeCloseTo(0.15, 9);
    expect(toUnit('0.2', { unit: 'fraction', value: 0.15 })!.value).toBeCloseTo(0.2, 9);
    expect(toUnit('1,320', { unit: 'OMR/yr', value: 38500 })!.value).toBe(1320);
  });
});

describe('equipment quotation reader', () => {
  it('reads a table with item, qty, unit price and total; totals and freight are not items', () => {
    const rows = [
      ['ACME Process Equipment – Quotation Q-2291', '', '', ''],
      ['All prices in USD, FOB Shanghai', '', '', ''],
      ['Item', 'Description', 'Qty', 'Unit price', 'Total'],
      ['1', 'P-101 Centrifugal acid pump', '2', '42,500', '85,000'],
      ['2', 'E-201 Waste heat boiler', '1', '1,250,000', '1,250,000'],
      ['3', 'Sulphur furnace', '1', '380000', '380000'],
      ['', 'Freight', '', '', '25,000'],
      ['', 'Grand total', '', '', '1,740,000'],
    ];
    const q = parseQuotation({ rows });
    expect(q.currency).toBe('USD');
    expect(q.items.map((x) => x.qty)).toEqual([2, 1, 1]);
    expect(q.items[0].unitPrice).toBe(42500);
    expect(q.items.some((x) => /freight|total/i.test(x.name))).toBe(false);
    expect(q.statedTotal).toBe(1740000);
  });
  it('reads priced lines from PDF text', () => {
    const text = `Quotation – all prices in EUR\nItem Description Qty Unit price Amount\n1 Spray dryer SD-300 1 640,000 640,000\n2 Screw conveyor 3 18,000 54,000\n3 Bagging machine 1 95,000 95,000\nSubtotal 789,000\nVAT 5% 39,450`;
    const q = parseQuotation({ text });
    expect(q.currency).toBe('EUR');
    expect(q.items).toHaveLength(3);
    expect(q.items[1]).toMatchObject({ qty: 3, unitPrice: 18000, total: 54000 });
    expect(omrPer('EUR', 0.3845, 1.0989)).toBeCloseTo(0.3845 * 1.0989, 9);
  });
});
