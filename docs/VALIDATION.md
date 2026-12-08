# Validation

Four independent layers. All are reproducible from the repository.

## 1. Textbook benchmarks (`tests/finance.test.ts`)

Closed-form results the engine must reproduce exactly (tolerance ≤ 1e-6 unless stated):

| Check | Expected |
|---|---|
| NPV of −1000 then 5 × 300 at 10 % | 137.236 |
| IRR of −1000, 5 × 300 | 15.238 % |
| IRR of −100, 110 | 10 % |
| Payback with interpolation, −1000 then 4 × 300 | 3.333 y |
| Capital recovery factor, 8 %, 25 y | 0.093679 |
| Annuity loan | fully repaid; payment = P × CRF |
| Integrated model with no tax | reproduces the textbook NPV and IRR |
| MSP | gives NPV = 0 (price = 1000 / 3.790787 / 1000 = 0.263797) |
| Break-even utilisation | fixed cost / unit contribution |

**Oman tax rules.** Each rule has its own test:
- 15 % CIT.
- Losses carried forward for 5 years, then expiring.
- Tax-holiday profits exempt, with holiday-period losses carried indefinitely.
- Customs duty capitalised once, and removed by a zone exemption.
- Non-recoverable VAT capitalised; recoverable VAT treated as a timing item that nets to zero.
- Machinery depreciated on a declining balance, with a balancing allowance in the final year.
- Working capital invested and fully recovered.

## 2. Excel export cross-check (`scripts/verify-excel.py`)

The Excel workbook rebuilds the whole cash flow with native formulas: tax, loss expiry, depreciation, debt, NPV and IRR. A matching NPV therefore checks two separate implementations against each other.

**Procedure:**
1. `XLSX_OUT=out npx vitest run tests/xlsx-export.test.ts` writes one workbook per archetype.
2. The script removes every cached value with openpyxl, so nothing pre-computed survives.
3. LibreOffice (headless) recalculates the workbook.
4. The script compares the spreadsheet NPV with the engine NPV.

**Result:** all 13 archetypes match. The largest relative difference is 1.37 × 10⁻¹¹.

**Bugs found:** the first run looked perfect only because LibreOffice reused cached values. Once the cache was removed, two real differences appeared. A 6 % gap came from loss expiry. IRR returned #N/A whenever the IRR was negative. Both were fixed.

## 3. Industry case-study comparison

Each figure below is the platform's default result for that archetype, with no tuning towards the benchmark. 1 OMR = 2.6008 USD (pegged).

| Case | Platform result | Published benchmark | Assessment |
|---|---|---|---|
| **Green ammonia**, 100 kt/y, Duqm | MSP 469.5 OMR/t ≈ **USD 1,221/t**; FCI 188 M OMR ≈ USD 489 M | Levelised cost of renewable ammonia across 63 countries is USD 550–2,660/t. The Middle East average is about USD 790/t (2022 USD) [1]. India's SECI auction reached USD 641/t [2]. | Within the published range and about 50 % above the Middle East average. Two reasons are plausible: the plant is mid-sized (100 kt/y; studies often assume ≥ 1 Mt/y), and the electrolyser and storage CAPEX is conservative. The verdict (not feasible at today's ammonia price) is consistent with the IEA's finding that electrolytic ammonia costs about 3× the conventional route [2]. |
| **Solar PV**, about 20 MWp, Sohar | MSP 23.0 OMR/MWh ≈ **USD 0.060/kWh**; FCI ≈ USD 830/kW | The 2024 global weighted-average LCOE for solar PV is USD 0.043/kWh, with an installed cost of USD 691/kW [3]. | About 39 % above the global average. That is expected: the plant is smaller than utility-scale averages, it pays 15 % CIT, and it uses a commercial WACC (8.5 %) rather than the concessional finance behind record tariffs. The installed cost is within 20 % of IRENA's. |
| **SWRO desalination**, 20,000 m³/d, Duqm | MSP 0.352 OMR/m³ ≈ **USD 0.92/m³** | Hassyan SWRO (Dubai, 120 MIGD ≈ 545,000 m³/d) set a record levelised tariff of USD 0.277/m³ in 2021 [4]. | About 3.3× the record tariff, at 1/27 of its scale. With the usual 0.6–0.7 capacity exponent, unit CAPEX alone should be roughly 3–4× higher, so the result is consistent. The platform concludes that a small merchant SWRO cannot compete with the OPWP bulk tariff. That matches the market: the IWPs Oman has awarded are large (200,000–280,000 m³/d) [5]. |

**Sources** (retrieved 3 Dec 2026):
1. Shin, Lai, Ibrahim and Zang (2025), *Toward a sustainable energy future using ammonia as an energy carrier: global supply chain cost and greenhouse gas emissions*, Energy & Environmental Science. https://pubs.rsc.org/en/content/articlehtml/2026/ee/d5ee05571g
2. IEA, *Breakthrough Agenda Report 2025: Fertilisers*. https://www.iea.org/reports/breakthrough-agenda-report-2025/fertilisers
3. IRENA (2025), *Renewable Power Generation Costs in 2024: Summary*. https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2025/Jul/IRENA_TEC_RPGC_in_2024_Summary_2025.pdf
4. The National (31 Mar 2021), *Dewa signs $408m water purchase agreement for Hassyan desalination plant*. https://www.thenationalnews.com/business/energy/dewa-signs-408m-water-purchase-agreement-for-hassyan-desalination-plant-1.1194774
5. MEED (10 Dec 2015), *Oman awards IWP contracts*. https://www.meed.com/oman-awards-iwp-contracts

**Limitations.** These are order-of-magnitude checks against public benchmarks with different scales, years and financing, not like-for-like audits. A Class 3 estimate needs vendor quotes.

## 3b. Like-for-like checks against real plants (`src/engine/validation.ts`, `tests/validation.test.ts`)

Each case is entered at the real plant's own capacity and run live through the same engine the user sees (page *Checked against real projects*, with an *Open as project* button). Nothing is tuned towards the benchmark. Status: **match** within the band (±20–35 % by figure; AACE 18R-97 quotes study-level estimates at roughly −30 % / +50 %), **close** within twice the band, otherwise **explained**. Re-run on 8 Dec 2026 (DB 2026.12.08) after the switch to item-by-item equipment scaling (section 3a below):

| Case | Figure | Published | Platform | Diff. | Status |
|---|---|---|---|---|---|
| Ibri II solar IPP, Oman, 500 MW | Installed cost | USD 822/kW (USD 400–422 M; AIIB, ACWA) | USD 644/kW | −22 % | close (2019 prices, per kW AC; substation and controls scale less than modules) |
| IRENA 2024 global solar PV | Installed cost | USD 691/kW | USD 759/kW | +10 % | match |
| IRENA 2024 global solar PV | LCOE / MSP | USD 0.043/kWh | USD 0.056/kWh | +29 % | close (15 % tax, commercial WACC, 20 MWp) |
| Hassyan SWRO, Dubai, 545,000 m³/d | Water price | USD 0.277/m³ | USD 0.53/m³ | +91 % | explained: electricity at the Omani 25 bz/kWh tariff is USD 0.25/m³; without it USD 0.31/m³ (+11 %) |
| Coromandel H₂SO₄, India, 1,650 t/d | Plant cost | USD 48 M | USD 78 M | +62 % | explained: Indian vs Gulf construction cost, owner's costs included |
| Ma'aden Waad Al Shamal H₂SO₄, 3 × 5,050 t/d | EPC cost | USD 764 M incl. 2 × 75 MW power | USD 459 M | −40 % | close: power plants not in the platform figure |
| ACI Sulphur 80 WDG, Bangladesh, 4,000 t/yr | Total project cost | USD 1.96 M | USD 1.86 M | −5 % | match |
| ACI Sulphur 80 WDG | Simple payback | ≈ 3.2 yr | 5.0 yr | +55 % | close (85 % sold, ramp-up year) |
| EIRI Sulphur 80 WDG report, 6,500 t/yr | Break-even | 57 % | 31 % | −46 % | close (Indian prices) |
| Green ammonia, Middle East (Shin et al. 2025) | MSP | USD 790/t | USD 882/t | +12 % | match |
| Barka 5 IWP, Oman, 100,000 m³/d (added 7 Dec) | Project cost | OMR 52 M | OMR 30 M | −42 % | close (reported cost includes an on-site solar plant and developer costs) |
| Sohar Flour Mills phase 1, 550 t/d | Capex | OMR 15 M (2017) | OMR 24.1 M | +61 % | explained (2017 cost; government silos built separately) |
| Salalah Mills new 600 t/d mill | Investment | OMR 7.5 M (2015) | OMR 25.5 M | +240 % | explained (extension at an existing mill; only the milling line bought) |
| PDO, Oman (2024) | Cash operating cost | USD 7.4/bbl | USD 9.0/bbl | +22 % | match |
| OIES greenfield LNG benchmark | Capex per t/yr | USD 1,050/tpa | USD 715/tpa | −32 % | close (one 3.8 Mt/yr train; item-by-item scaling gives stronger economies of scale than the OIES average) |
| OMIFCO, Sur, 2 trains, 1.65 Mt/yr urea (added 7 Dec) | Plant cost | USD 1,000 M (2006) | USD 1,528 M | +53 % | explained (2002–05 construction cost vs today's prices) |

Mazoon Dairy (OMR 100 M) was considered and left out: its cost covers a 1,500 ha farm and up to 25,000 cows, while the dairy archetype is the processing plant only, so any agreement would be a coincidence.

**Fix made from this check.** Ma'aden first came out at USD 329 M (−57 %), because a 5 Mt/yr plant was scaled as one giant train with the 0.65 exponent. Real plants above the largest train size are built as parallel trains, so the engine now uses E = N^0.95 × E_ref × ((Q/N)/Q_ref)^n above `maxTrainCapacity` (5,050 t/d for sulphuric acid), giving USD 458 M.


### 3a. Item-by-item equipment scaling (8 Dec 2026)

The delivered equipment cost is no longer split equally or scaled with one exponent. Each archetype item has a typical share of E at the reference size (`src/data/equipmentSplit.ts`; engineering estimates of cost structure, the GCC split follows the NIIR machinery list) and its own cost–capacity exponent, C_i = share_i × E_ref × (Q/Q_ref)^n_i (`src/engine/equipment.ts`):

| Equipment type | n | Basis |
|---|---|---|
| Centrifugal pump | 0.55 | Smith 2005, Table 2.1 (4–700 kW) |
| Compressor (motor-driven) | 0.46 | Smith 2005, Table 2.1 (250–10,000 kW) |
| Large turbine-driven compressor | 0.60 | above Smith's range, six-tenths rule |
| Fan / blower | 0.76 | Smith 2005 |
| Shell-and-tube exchanger | 0.68 | Smith 2005 |
| Water-tube boiler | 0.81 | Smith 2005 |
| Atmospheric storage tank | 0.53 | Smith 2005 |
| Silo | 0.70 | Smith 2005 |
| Agitated vessel | 0.45 | Smith 2005 |
| Dryer | 0.65 | Smith 2005 |
| Cooling tower | 0.63 | Smith 2005 |
| Other process equipment (crushers, mills, reactors, columns, packing lines…) | 0.60 | six-tenths rule (Peters et al. 2003; Kingsbury et al. 2012) |
| Modular units (PV modules, extrusion lines, wells, houses, vehicles, floor area) | 1.00 | identical units in parallel |
| Electrolyser | 0.90 | stacks modular, balance of plant six-tenths (estimate) |
| Labs, controls, software, jetties | 0.30 | largely fixed (estimate) |

At the reference capacity E is unchanged, so every calibration point holds. The 14 check cases were re-run: 10 keep their status; Ibri II (−22 %) and the OIES LNG benchmark (−32 %) move from match to close because fixed items (substation, jetty, tank) now scale more weakly; Sohar Flour (+61 %) and OMIFCO (+53 %) cross from close to explained by 2 and 8 points. A customer's own equipment list now also rescales item by item (each line has an editable n) when the capacity changes.

## 4. The 7 course test cases (`tests/cases.test.ts`)

Each case runs exactly as the app does in offline mode:
1. The keyword classifier picks the archetype.
2. The project is built from database defaults.
3. If no location is given, the location matrix chooses one.
4. The full analysis runs.

The test locks in each verdict, so a data or engine change that flips one is caught. MSP is in OMR per product unit (t, MWh, m³, cup).

| Case | Archetype | Location | Verdict | TCI (OMR) | NPV (OMR) | IRR | Payback (y) | MSP | P(NPV>0) |
|---|---|---|---|---|---|---|---|---|---|
| Green ammonia (Duqm) | green_ammonia | duqm | Currently not feasible | 202,910,400 | −156,575,328 | −3.1 % | n/a | 469.5 /t | 0 % |
| HDPE pipes | hdpe_pipe | sohar_fz | Conditionally feasible | 7,864,620 | −9,063 | 8.6 % | 9.1 | 600.1 /t | 35 % |
| Solar PV plant | solar_pv | sohar_fz* | Conditionally feasible | 6,541,260 | 820,114 | 10.1 % | 9.3 | 23.00 /MWh | 36 % |
| Water treatment (SWRO) | swro | duqm* | Currently not feasible | 9,850,890 | −9,814,328 | −16.7 % | n/a | 0.3519 /m³ | 0 % |
| Greenhouse farming | greenhouse | sohar_fz* | Currently not feasible | 1,571,360 | −1,993,994 | −28.3 % | n/a | 697.8 /t | 0 % |
| Date processing | date_processing | nizwa | Conditionally feasible | 4,154,720 | −132,238 | 8.9 % | 9.1 | 555.6 /t | 19 % |
| Small café | cafe | muscat | Conditionally feasible | 60,000 | 26,230 | 19.5 % | 4.4 | 1.521 /cup | 42 % |

\* Location chosen by the platform.

**Changes since the first version (4 Dec 2026).** Three data and model updates lowered NPVs slightly: Omani salaries now escalate at the mandatory 3 %/yr increment (MR 317/2025); the cost of equity is a CAPM build-up (13.3 % instead of a 13 % estimate); and the industrial gas price is the 2026 IGC–OMIFCO contract price (USD 5.41/MMBtu instead of a USD 3.5 estimate). HDPE and date processing now have slightly negative base-case NPVs but stay *conditionally feasible* because the optimistic scenario is positive. No verdict changed class.

**Showcase: 400,000 t/yr green ammonia in Duqm (realistic case, corrected 7 Dec 2026).** Saved in every browser under Saved projects. It uses the database defaults (including the full equipment cost, electrolysers at IEA's USD 1,900–2,500/kW outside China) plus two cited customer inputs: an FOB price of OMR 343/t (Fertiglobe's FOB bid of EUR 811/t in the H2Global pilot auction; the EUR 1,000/t headline is delivered to Rotterdam, Ammonia Energy Association 2025) and firm 24/7 renewable power at 25 bz/kWh (capital charge of Masdar's USD 6.1 bn, 1 GW round-the-clock solar + battery project, equal to Oman's non-residential tariff). Result (8 Dec 2026, item-by-item equipment scaling): TCI ≈ OMR 602 M (USD 1.56 bn), NPV ≈ OMR −430 M, IRR ≈ −1.7 % vs WACC 8.7 %, MSP ≈ USD 1,222/t, verdict *Currently not feasible*. The earlier "feasible" version used the delivered price as a plant-gate price, daytime-only solar power cost for 8,000 h/yr operation, and a 32 % Chinese-electrolyser discount. `tests/cases.test.ts` locks the new result.

**Showcase: 1.2 Mt/yr green ammonia in Duqm (feasible case – ACME-style terms).** Saved beside the realistic case. Same site and price (OMR 343/t FOB), built the way ACME is building its Duqm project: 1.2 Mt/yr expansion scale (S&P Global, Mar 2024), Chinese alkaline electrolysers as ACME uses (Shuangliang and Sungrow, Ammonia Energy Association, Feb 2025; −32 % equipment per IEA), captive renewable power at the database Duqm generation cost ≈ 15.5 bz/kWh (ACME builds its own solar, MEES), and 73 % project debt as at NEOM (USD 6.1 bn of 8.4 bn). Result (8 Dec 2026, item-by-item equipment scaling): TCI ≈ OMR 998 M (USD 2.59 bn), NPV ≈ OMR +848 M, IRR ≈ 15.1 % vs WACC 7.7 %, MSP ≈ USD 698/t. The cost of firming power for 8,000 h/yr is not included: the case stays feasible up to about 17 bz/kWh and becomes not feasible at the Masdar 24/7 solar + battery benchmark of ≈ 25 bz/kWh (`tests/cases.test.ts`).

**Reading the results.** The "not feasible" verdicts are honest outcomes, not errors. The model reports them along with what would have to change:
- Green ammonia needs about USD 1,221/t, against the model's offtake assumption of about USD 750/t (OMR 288/t, an estimate flagged for verification with offtake term sheets).
- A small SWRO plant cannot beat the bulk water tariff of 0.217 OMR/m³.
- Greenhouse production costs exceed the farm-gate price.

Each project's *Executive dashboard* lists the changes needed to become feasible.

## New sectors (5 Dec 2026)

Base case for each new archetype with database defaults and the platform's own location choice. These are screening results (AACE Class 5), not investment advice.

| Archetype | Location | Verdict | TCI (OMR) | NPV (OMR) | IRR | Payback (y) | MSP | Income tax |
|---|---|---|---|---|---|---|---|---|
| LNG liquefaction, 1 Mtpa | sur | Feasible | 549,388,980 | 380,182,371 | 15.2 % | 5.6 | 204.94 /t | 15 % |
| Onshore oil field, 10,000 bbl/d | ibri | Highly feasible | 128,129,819 | 486,877,137 | 36.6 % | 2.6 | 8.11 /bbl | 55 % |
| Dairy processing, 50,000 kL/yr | buraimi | Conditionally feasible | 32,001,600 | −12,853,538 | 3.3 % | 16.3 | 462.38 /kL | 15 % |
| Broiler farm + processing, 20,000 t/yr | ibri | Conditionally feasible | 39,966,600 | −3,475,206 | 7.7 % | 10.7 | 1,026.40 /t | 15 % |
| Flour mill, 100,000 t/yr | sohar_fz | Conditionally feasible | 24,217,000 | −8,553,493 | 4.5 % | 16.4 | 240.51 /t | 15 % |

**Plausibility checks.**
- Oil: the minimum selling price of OMR 8.11/bbl (≈ USD 21/bbl) is above PDO's 2024 unit operating cost of USD 7.4/bbl, as it must be once capital and tax are added. The result assumes a flat plateau with no reservoir decline and taxes profit at 55 % as a proxy for the EPSA, so it overstates value for a real field. Run the sensitivity page on price and life.
- LNG: the minimum selling price of OMR 205/t is ≈ USD 10.3/MMBtu. That covers feed gas at the 2026 Omani contract price (≈ USD 5.4 × 57.8 MMBtu/t), plus liquefaction ≈ USD 4/MMBtu. That liquefaction cost is above GECF's Middle East median of 2.05 USD/MMBtu because a 1 Mtpa greenfield train is small and does not share an existing site.
- Food: dairy, poultry and flour show thin or negative base-case margins. This matches the low ex-factory prices and imported feed and grain. The verdicts stay *conditional* because the optimistic scenarios are positive.


## Sulphuric acid case (6 Dec 2026)

Sohar Freezone, 1,500 t/d (495 kt/yr), sulphur-burning DCDA: FCI ≈ OMR 28.1 M (USD 73 M) and TCI ≈ OMR 31.8 M. The installed cost per t/d is checked against two published projects (Coromandel ≈ USD 31 k, Ma'aden ≈ USD 50 k per t/d) in `tests/sulphur-gas.test.ts`. At 2026 prices (sulphur USD 765/t, acid USD 310/t) NPV ≈ OMR 13.9 M, IRR 13.3 % vs WACC 8.7 %, margin ≈ 6 % per tonne – feasible only with the free-zone tax holiday and thin against sulphur price swings. Build period 2 years (40/60).

## Sulphur 80% WDG case (6 Dec 2026)

Sohar Freezone, 5,000 t/yr: TCI ≈ OMR 0.82 M (USD 2.1 M) vs ACI Bangladesh USD 2 M for 4,000 t/yr (2008). Unit cost ≈ OMR 529/t vs price 634/t (≈ 17 % margin); IRR ≈ 33 %, payback ≈ 3.8 yr, break-even ≈ 37 % of capacity – in line with EIRI's 32 % rate of return and ACI's ~3-year payback. The result depends mostly on the product price and the share of output that can be sold, since the Omani market is small.

## Heavy industry archetypes (7 Dec 2026, DB 2026.12.07c)

Four archetypes added: ammonia–urea, methanol, cement and primary aluminium. Each capital cost is anchored on a published Omani project, so these projects are **calibration points, not independent checks**. They are not listed as validation cases (except OMIFCO's original 2006 complex, which is independent of the third-train estimate used for calibration).

| Archetype | Cost anchor | Price | Default result (10-run MC) |
|---|---|---|---|
| Ammonia–urea 1.3 Mt/yr | OMIFCO third train ≈ USD 1 bn (Zawya; planned) | WB urea USD 407.5/t (Sep 2026) | IRR 19.6 %, NPV ≈ OMR +542 M |
| Methanol 1 Mt/yr | Salalah Methanol EPC ≈ USD 720 M (2009, no escalation – low confidence) | Intratec ME spot USD 373/t (May 2026) | IRR 12.7 %, NPV ≈ OMR +143 M |
| Cement 3.9 Mt/yr | Oman Cement 10,000 t/d line USD 300 M (2021, brownfield) | OMR 20.3/t (OCC 2025 revenue ÷ tonnes) | IRR 1.1 %, NPV ≈ OMR −104 M |
| Aluminium smelter 360 kt/yr | Sohar Aluminium USD 2.4 bn (2009; power plant scope unclear – low confidence) | WB/LME USD 3,283/t (Sep 2026) | IRR 15.0 %, NPV ≈ OMR +749 M |

Estimates still in use (marked in the app): limestone/gypsum cost, coke and pitch price, cement and aluminium price ranges, energy use per tonne from typical values. The greenfield cement result is weak because the Omani cement market price is low (≈ OMR 20/t) relative to a new plant's capital charge; existing, depreciated plants are profitable.
