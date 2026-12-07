import { DB_VERSION, val } from './db';
import { newSpec, type ProjectSpec } from '../engine/builder';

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
