// Demo case built to show every feature of the platform in one project (7 Dec 2026).
// Every number comes from the cited database or the archetype; the few demo choices are labelled as such.
import { assessByProducts } from '../engine/byproducts';
import { buildInputs, newSpec, suggestedEquipment, type ProjectSpec } from '../engine/builder';
import { DB_VERSION } from './db';
import { findTemplate } from './templates';

export const DEMO_ID = 'demo_sulphuric_acid_sohar';

export const DEMO_NOTES = [
  'DEMO CASE – built to show everything the platform can do. Values come from the cited database; demo choices are labelled. Not an investment assessment.',
  'Presenter walk-through:',
  '1. Result → Executive dashboard: the decision banner (verdict, NPV, IRR vs WACC, payback, total investment), the plain-language summary, the cash-flow chart with the 2-year build period shaded, and the three scenarios.',
  '2. Start → Home & projects, project form: step 6 shows the itemised equipment list (10 tagged items from the process diagram); steps 7–8 show the 2-year construction schedule and the loan with a 2-year grace period (interest only) then 10 years of repayment.',
  '3. Plant → Process flow diagram: the sulphur-burning acid plant with equipment tags, and the 3D model next to it; click a unit to highlight it in both.',
  '4. Money → Capital expenditure: equipment, installation factors, contingency, start-up and working capital, plus the editable equipment list.',
  '5. Money → Operating expenditure: sulphur at the cited market price, utilities at the cited Sohar tariffs, staff with Omani social insurance.',
  '6. Result → Executive dashboard, By-products panel: waste-heat electricity is counted as sold to a neighbouring plant at the low end of the cited value (demo choice – it needs a signed supply agreement). Press “Undo” to see the NPV without it.',
  '7. Money → Financial analysis: break-even chart, yearly revenue/cost/profit, loan schedule and the full cash-flow table.',
  '8. Money → Taxation & regulations: Sohar Freezone – 15 % CIT after the zone tax holiday, customs exempt, VAT zero-rated; losses carried forward during the holiday.',
  '9. Money → Sensitivity & risk: tornado, spider, scenarios, 600-run Monte Carlo and the risk matrix; the cards show how far the price can fall before NPV turns negative.',
  '10. Market → Location comparison: the full model is re-run at every suitable site; change the weights live.',
  '11. Result → Report generation: download the report as PDF, Word or Excel, with sources and the AI-use statement.',
  'Try live: change the sulphur price or the loan grace period and watch every page update.',
].join('\n');

export function demoCase(): ProjectSpec {
  const at = '2026-12-07T00:00:00.000Z';
  const base = newSpec({
    idea: 'Sulphuric acid plant burning sulphur from Omani refineries, with waste-heat power, in Sohar Freezone',
    templateId: 'sulphuric_acid',
    name: 'DEMO – Sulphuric acid plant, Sohar Freezone (shows every feature)',
    capacity: null,
    locationId: 'sohar_fz',
    dbVersion: DB_VERSION,
  });
  const spec: ProjectSpec = { ...base, id: DEMO_ID, createdAt: at, updatedAt: at, notes: DEMO_NOTES, financing: { debtFraction: 0.65, tenor: 10, grace: 2 } };

  // Equipment list from the tagged units of the process diagram, starting from the scaled estimate.
  const built = buildInputs(spec);
  const t = findTemplate(spec.templateId)!;
  const names = (t.pfd?.nodes ?? []).filter((n) => n.equipment).map((n) => `${n.equipment} ${n.label}`);
  spec.equipmentEdit = suggestedEquipment(names, built.inputs.equipmentCost, built.inputs.importedEquipmentShare).map((e) =>
    /storage/i.test(e.name) ? { ...e, imported: false, basis: 'Demo: equal split of the scaled estimate; tanks assumed fabricated in Oman – replace with a quotation' } : { ...e, basis: 'Demo: equal split of the scaled estimate – replace with a quotation' },
  );

  // By-product: count the waste-heat electricity as sold at the low end of its cited value (demo choice).
  const row = assessByProducts(built.inputs).rows.find((r) => r.verdict === 'buyer_needed' && r.marketPrice !== undefined);
  if (row) {
    spec.overrides[`byProducts.${row.index}.price`] = {
      value: Math.round(row.marketPrice! * 100) / 100,
      by: 'user',
      at,
      confidence: 'low',
      sources: row.sources,
      note: 'Demo choice: counted as sold to a neighbouring plant at the low end of the cited value; requires a signed supply agreement.',
    };
  }
  return spec;
}

/** Calcium carbonate (GCC) case requested on 8 Dec 2026: 100,000 t/yr in Sohar Industrial Estate, archetype defaults. */
export const GCC_ID = 'case_calcium_carbonate_sohar';
export function calciumCarbonateCase(): ProjectSpec {
  const at = '2026-12-08T00:00:00.000Z';
  const base = newSpec({
    idea: 'Ground calcium carbonate (GCC) plant grinding Omani limestone to 45/75 µm filler grades, 100,000 t/yr',
    templateId: 'calcium_carbonate',
    name: 'Calcium carbonate (GCC) plant 100,000 t/yr – Sohar Industrial Estate',
    capacity: 100_000,
    locationId: 'sohar_ic',
    dbVersion: DB_VERSION,
  });
  return { ...base, id: GCC_ID, createdAt: at, updatedAt: at };
}
