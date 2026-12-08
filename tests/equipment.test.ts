// Item-by-item equipment cost: realistic shares and a published cost–capacity exponent per item.
import { describe, expect, test } from 'vitest';
import { EQUIPMENT_SPLIT } from '../src/data/equipmentSplit';
import { TEMPLATES, findTemplate } from '../src/data/templates';
import { equipmentTotal, newSpec, suggestedEquipment } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';
import { EQUIPMENT_TYPES, scaledEquipment } from '../src/engine/equipment';

describe('equipment split', () => {
  test('every archetype has a split matching its equipment list, summing to 100 %, not equal', () => {
    for (const t of TEMPLATES) {
      const sp = EQUIPMENT_SPLIT[t.id];
      expect(sp, t.id).toBeTruthy();
      expect(sp.length, t.id).toBe(t.equipmentList.length);
      expect(sp.reduce((s, x) => s + x[0], 0), t.id).toBeCloseTo(100, 0);
      expect(new Set(sp.map((x) => x[0])).size, t.id).toBeGreaterThan(1);
      for (const x of sp) expect(EQUIPMENT_TYPES[x[1]], `${t.id} ${x[1]}`).toBeTruthy();
    }
  });

  test('E at the reference capacity is unchanged (calibrations hold)', () => {
    for (const t of TEMPLATES) expect(scaledEquipment(t, 1).total / t.equipmentCostRef, t.id).toBeCloseTo(1, 6);
  });

  test('bigger plant: every item costs more, each at its own rate', () => {
    const t = findTemplate('sulphuric_acid')!;
    const a = scaledEquipment(t, 1).lines;
    const b = scaledEquipment(t, 2).lines;
    b.forEach((l, k) => {
      expect(l.cost).toBeGreaterThan(a[k].cost);
      expect(l.cost / a[k].cost).toBeCloseTo(Math.pow(2, l.n), 6);
    });
    const growth = new Set(b.map((l, k) => (l.cost / a[k].cost).toFixed(3)));
    expect(growth.size).toBeGreaterThan(2);
  });

  test('suggested list carries the realistic split and keeps E', () => {
    const a = analyse(newSpec({ idea: 'gcc', templateId: 'calcium_carbonate', capacity: 100_000, budget: null, locationId: 'sohar_ic' }), 0);
    const rows = suggestedEquipment(a.built.equipmentLines, a.result.inputs.equipmentCost);
    expect(equipmentTotal(rows) / a.result.inputs.equipmentCost).toBeCloseTo(1, 3);
    const mills = rows.find((r) => /Grinding mills/.test(r.name))!;
    expect(mills.qty).toBe(2);
    expect(mills.qty * mills.unitCost / a.result.inputs.equipmentCost).toBeGreaterThan(0.3); // NIIR: mills are the biggest item
    expect(rows.find((r) => /QC lab/.test(r.name))!.n).toBe(0.3);
  });

  test('a customer list entered at one capacity rescales item by item', () => {
    const base = newSpec({ idea: 'gcc', templateId: 'calcium_carbonate', capacity: 100_000, budget: null, locationId: 'sohar_ic' });
    const list = [{ name: 'Mill', qty: 1, unitCost: 500_000, imported: true, n: 0.6 }, { name: 'Lab', qty: 1, unitCost: 100_000, imported: true, n: 0.3 }];
    const e1 = analyse({ ...base, equipmentEdit: list, equipmentEditCapacity: 100_000 }, 0).result.inputs.equipmentCost;
    const e2 = analyse({ ...base, capacity: 200_000, equipmentEdit: list, equipmentEditCapacity: 100_000 }, 0).result.inputs.equipmentCost;
    expect(e1).toBeCloseTo(600_000, 0);
    expect(e2).toBeCloseTo(500_000 * 2 ** 0.6 + 100_000 * 2 ** 0.3, 0);
  });
});
