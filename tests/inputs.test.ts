import { expect, test } from 'vitest';
import { DB_VERSION } from '../src/data/db';
import { newSpec, type ProjectSpec } from '../src/engine/builder';
import { analyse } from '../src/engine/engineering';
const KEYS = ['price','utilisation','salesFraction','operatingHours','marketingPctRevenue','byProducts.0.price','equipmentCost','importedEquipmentShare','landArea','sitePrep','startupPct','workingCapitalPct','salvagePct','rawMaterials.0.price','rawMaterials.0.qtyPerUnit','electricityPrice','electricityKwhPerUnit','waterPrice','waterM3PerUnit','gasPriceUsd','gasMMBtuPerUnit','fuelPrice','consumablesPerUnit','packagingPerUnit','transportKmToMarket','freightRate','labour.0.count','labour.0.monthlySalary','maintenancePct','insurancePct','landRentPerM2','adminPctOfLabour','licencesAnnual','otherFixedAnnual','interestRate','costOfEquity','priceEscalation','costEscalation','citRate','taxHolidayYears','customsRate','discountRateOverride','constructionYears','lossCarryForwardYears'];
// Every input the user can edit must move the result, except where Omani rules or the project make it irrelevant.
const EXPECTED: Record<string, string[]> = {
  pp_plant: ['byProducts.0.price(missing)', 'fuelPrice'],
  urea_plant: ['byProducts.0.price(missing)', 'importedEquipmentShare', 'rawMaterials.0.price(missing)', 'rawMaterials.0.qtyPerUnit(missing)', 'fuelPrice', 'customsRate', 'lossCarryForwardYears'],
  dairy_plant: ['importedEquipmentShare', 'fuelPrice', 'customsRate', 'lossCarryForwardYears'],
};
// fuelPrice: these plants burn no diesel. Duqm/Sohar FZ: customs exempt, so customs rate and imported share do not matter;
// a 10-year tax holiday carries losses for its whole length, so the 5-year limit does not bind.
test('every editable economic input changes the result', () => {
  for (const [tid, loc] of [['pp_plant','rusayl'],['urea_plant','duqm'],['dairy_plant','sohar_fz']] as const) {
    const s0 = newSpec({ idea: tid, templateId: tid, name: tid, capacity: null, budget: null, locationId: loc, dbVersion: DB_VERSION });
    const a0 = analyse(s0, 0); const n0 = a0.result.kpis.npv; const i = a0.result.inputs as any;
    const dead: string[] = [];
    for (const k of KEYS) {
      const cur = k.split('.').reduce((o: any, p) => o?.[p], i);
      if (cur === undefined) { dead.push(k + '(missing)'); continue; }
      const nv = cur === null ? 0.12 : cur === 0 ? 1 : Number.isInteger(cur) && cur < 40 ? cur + 1 : cur * 1.3;
      const s: ProjectSpec = { ...s0, overrides: { [k]: { value: nv, by: 'user' } as any } };
      const n = analyse(s, 0).result.kpis.npv;
      if (n === n0) dead.push(k);
    }
    for (const [lab, f] of [['debt', { debtFraction: 0.4 }], ['tenor', { tenor: 12 }], ['grace', { grace: 2 }]] as const) {
      const s: ProjectSpec = { ...s0, financing: { ...s0.financing, ...f } as any };
      const r = analyse(s, 0).result.kpis; if (r.npv === n0 && r.equityNpv === a0.result.kpis.equityNpv) dead.push('financing.' + lab);
    }
    const sl = analyse({ ...s0, lifetime: 30 }, 0).result.kpis.npv; if (sl === n0) dead.push('lifetime');
    expect(dead, `${tid} at ${loc}`).toEqual(EXPECTED[tid]);
  }
});
