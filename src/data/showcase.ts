import { DB_VERSION, val } from './db';
import { newSpec, type ProjectSpec } from '../engine/builder';
import { analyse } from '../engine/engineering';

/**
 * Showcase project: 400,000 t/yr green ammonia in Duqm, checked against published projects
 * (7 Dec 2026). Every changed value is a "Customer" input with its reason and source; all other
 * values are database defaults (including the equipment cost, ≈ IEA's USD 1,900–2,500/kW for
 * electrolysers bought outside China). The realistic verdict is "Currently not feasible".
 */
export const SHOWCASE_ID = 'showcase_green_ammonia_400kt';

/** H2Global pilot auction, Fertiglobe (Egypt): FOB bid EUR 811/t; EUR 189/t transport, logistics and duties to Rotterdam. */
export const SHOWCASE_FOB_EUR = 811;
/** Masdar round-the-clock project: USD 6.1 bn for 1 GW of continuous solar + battery power (financial close 13 Jul 2026). */
export const RTC_CAPEX_USD = 6.1e9;
export const RTC_BASELOAD_MW = 1000;

/** Capital charge of 24/7 solar + storage power, USD/MWh: capex × CRF(8 %, 25 y) / (1 GW × 8,760 h). O&M excluded, so a floor. */
export function rtcCapitalChargeUsdPerMwh(): number {
  const r = 0.08, n = 25;
  const crf = (r * (1 + r) ** n) / ((1 + r) ** n - 1);
  return (RTC_CAPEX_USD * crf) / (RTC_BASELOAD_MW * 8760);
}

export function showcaseFobOmrPerT(): number {
  return SHOWCASE_FOB_EUR * val('fx.eur_usd') * val('fx.usd_omr');
}

export function showcaseAmmonia(): ProjectSpec {
  const at = '2026-12-07T00:00:00.000Z';
  const s = newSpec({
    idea: 'Green ammonia plant, 400,000 t/yr, powered by round-the-clock renewable electricity for export, in Duqm',
    templateId: 'green_ammonia',
    name: 'Green ammonia 400 kt/yr – Duqm (realistic case)',
    capacity: 400000,
    locationId: 'duqm',
    dbVersion: DB_VERSION,
  });
  const price = Math.round(showcaseFobOmrPerT());
  const rtc = rtcCapitalChargeUsdPerMwh();
  return {
    ...s,
    id: SHOWCASE_ID,
    createdAt: at,
    updatedAt: at,
    notes:
      'Realistic case, checked against published projects on 7 Dec 2026. (1) Price: OMR 343/t FOB Duqm = the FOB part (EUR 811/t) of the first awarded Middle East green ammonia export contract (H2Global/Fertiglobe, Egypt, 2024); the EUR 1,000/t headline includes EUR 189/t shipping and duties to Rotterdam. That price is backed by a German subsidy (CfD), so an unsubsidised buyer would pay less. (2) Equipment: database cost (electrolysers at IEA’s USD 1,900–2,500/kW outside China); the earlier 32 % Chinese-electrolyser discount was removed. Scale check: NEOM (Saudi Arabia) cost USD 8.4 bn all-in, including its own 4 GW of solar and wind, for up to 600 t/d of hydrogen as ammonia. (3) Power: the plant runs 8,000 h/yr, which solar alone cannot supply; firm 24/7 renewable power is priced at 25 bz/kWh, the capital charge of Masdar’s round-the-clock solar + battery project (USD 6.1 bn for 1 GW) and equal to Oman’s non-residential tariff. Result: not feasible today; the minimum selling price is shown on the Dashboard.',
    overrides: {
      price: {
        value: price,
        by: 'user',
        at,
        confidence: 'medium',
        sources: ['aea_h2global_seci_2025', 'h2global_2024'],
        note: `FOB Duqm: EUR ${SHOWCASE_FOB_EUR}/t × ${val('fx.eur_usd')} USD/EUR × ${val('fx.usd_omr')} OMR/USD = OMR ${price}/t (≈ USD ${Math.round(price / val('fx.usd_omr'))}/t). This is the Fertiglobe FOB bid in the H2Global pilot auction (Ammonia Energy Association, Aug 2025); the EUR 1,000/t headline is delivered to Rotterdam and includes EUR 189/t transport, logistics and duties. H2Global pays it through a German subsidy (contract for difference), so it is an upper reference for an unsubsidised offtake. India’s SECI auctions cleared at about USD 604/t delivered (2025).`,
      },
      electricityPrice: {
        value: 0.025,
        by: 'user',
        at,
        confidence: 'low',
        sources: ['masdar_rtc_2026', 'observer_elec_2025'],
        note: `Firm 24/7 renewable power for an electrolyser running 8,000 h/yr. Solar alone produces only in daylight hours, so it cannot supply it, so the default solar LCOE was replaced. Anchor: Masdar’s round-the-clock project costs USD 6.1 bn for 1 GW of continuous power (5.2 GW PV + 19 GWh battery); capex × CRF(8 %, 25 y) / 8,760 GWh ≈ USD ${rtc.toFixed(0)}/MWh ≈ ${(rtc * val('fx.usd_omr')).toFixed(1)} bz/kWh before O&M. This equals Oman’s non-residential tariff of 25 bz/kWh (APSR 2025). A signed hybrid PPA quote should replace it.`,
      },
    },
  };
}

/**
 * Feasible case – ACME-style terms (7 Dec 2026). Same plant type and site, built the way ACME is
 * building its Duqm project: expansion scale (1.2 Mt/yr), Chinese alkaline electrolysers (Shuangliang
 * and Sungrow, as ACME actually uses), captive renewable power at generation cost, and NEOM-style
 * project-finance leverage (USD 6.1 bn debt of USD 8.4 bn). The price stays at the cited FOB 343.
 * The firming of round-the-clock power is NOT costed here – the realistic case shows that risk.
 */
export const SHOWCASE_FEASIBLE_ID = 'showcase_green_ammonia_acme';
export const ACME_EQUIPMENT_FACTOR = 0.68;
export const NEOM_DEBT_FRACTION = 0.73; // USD 6.1 bn / 8.4 bn

export function showcaseAmmoniaFeasible(): ProjectSpec {
  const at = '2026-12-07T00:00:00.000Z';
  const realistic = showcaseAmmonia();
  const s = newSpec({
    idea: 'Green ammonia plant, 1.2 Mt/yr, with captive solar and wind and Chinese alkaline electrolysers, for export, in Duqm',
    templateId: 'green_ammonia',
    name: 'Green ammonia 1.2 Mt/yr – Duqm (feasible case – ACME-style terms)',
    capacity: 1_200_000,
    locationId: 'duqm',
    dbVersion: DB_VERSION,
  });
  const defaultEquipmentCost = analyse(s, 0).result.inputs.equipmentCost;
  return {
    ...s,
    id: SHOWCASE_FEASIBLE_ID,
    createdAt: at,
    updatedAt: at,
    notes:
      'Feasible case built on the terms real producers are using. (1) Scale 1.2 Mt/yr: ACME’s stated expansion target for its Duqm project (S&P Global, Mar 2024); NEOM is the same size. (2) Chinese alkaline electrolysers: ACME’s Duqm phase 1 uses Shuangliang and Sungrow units (Ammonia Energy Association, Feb 2025); IEA puts Chinese alkaline systems at USD 500–1,100/kW vs 1,900–2,500/kW elsewhere ⇒ −32 % on equipment. (3) Captive renewable power at generation cost (database Duqm LCOE ≈ 15.5 bz/kWh): ACME builds its own solar (1 GW for phase 1, MEES). (4) 73 % project debt, as NEOM (USD 6.1 bn of USD 8.4 bn). (5) Price unchanged: OMR 343/t FOB (H2Global FOB bid). Duqm’s 10-year corporate tax exemption is already in the database and matches Hydrom’s up-to-10-year exemption. Main risk: the cost of firming power for 8,000 h/yr is not included; the case stays feasible up to about 17 bz/kWh, while Masdar’s 24/7 solar + battery benchmark is ≈ 25 bz/kWh (see the realistic case). Needs vendor quotes, a hybrid power design and lender term sheets.',
    overrides: {
      price: realistic.overrides.price,
      equipmentCost: {
        value: Math.round(defaultEquipmentCost * ACME_EQUIPMENT_FACTOR),
        by: 'user',
        at,
        confidence: 'medium',
        sources: ['aea_acme_electrolysers_2025', 'iea_cn_electrolysers'],
        note: 'Chinese alkaline electrolysers, as ACME uses at Duqm (Shuangliang and Sungrow, AEA Feb 2025). IEA 2025: USD 500–1,100/kW in China vs USD 1,900–2,500/kW elsewhere, ≈ 55 % lower on the ~58 % of equipment cost that is electrolysis ⇒ −32 % on delivered equipment cost. Scale check: TCI ≈ USD 2,470 per t/yr before power assets, vs NEOM’s USD 7,000 per t/yr that includes 4 GW of its own solar and wind.',
      },
      electricityPrice: {
        value: Math.round(analyse(s, 0).result.inputs.electricityPrice * 10000) / 10000,
        by: 'user',
        at,
        confidence: 'low',
        sources: ['mees_acme_yara_2024', 'irena_rpgc2024'],
        note: 'Captive renewable power at generation cost (database Duqm solar LCOE, IRENA 2024 costs), as ACME builds its own solar (1 GW for the 100 kt/yr phase 1, MEES Mar 2024). Firming for 8,000 h/yr (wind, storage, oversizing) is not costed: the case stays feasible up to about 17 bz/kWh; Masdar’s 24/7 solar + battery benchmark (≈ 25 bz/kWh) would make it not feasible. A hybrid power design is needed.',
      },
      debtFraction: {
        value: NEOM_DEBT_FRACTION,
        by: 'user',
        at,
        confidence: 'medium',
        sources: ['acwa_neom_fc'],
        note: 'Project-finance leverage of NEOM Green Hydrogen: USD 6.1 bn non-recourse debt from 23 lenders on USD 8.4 bn total investment = 73 %. Needs lender term sheets (and a long-term offtake such as Yara’s with ACME).',
      },
    },
  };
}
