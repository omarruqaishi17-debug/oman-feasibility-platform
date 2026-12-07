# Calculation and data audit – 7 December 2026

Scope: every formula in the financial model and every value in the database (DB 2026.12.07b, 180 datapoints, 121 sources). Update 7 Dec: DB 2026.12.07c adds 3 datapoints (methanol, alumina, Omani cement price) and 12 sources for the new heavy-industry archetypes – 183 datapoints, 133 sources.

## Formulas (checked by `tests/verify.test.ts` for the showcase and every archetype)

| Check | Rule | Result |
|---|---|---|
| NPV | Sum of unlevered free cash flows discounted at WACC, year 0 = first construction year | Matches an independent recomputation to 1e-9 |
| IRR | Rate that sets the NPV of the same cash flows to zero | NPV at IRR < 1e-6 of gross cash flows |
| WACC | D·Kd·(1 − CIT) + E·Ke; Ke = CBO repo 4.5 % + β × (ERP 4.23 % + Oman CRP 2.85 %) + size premium | Matches; β = 1 and size premium 2 % are marked as estimates |
| Tax | CIT × taxable income, zero in exemption years, losses carried forward | Matches |
| Payback | First year cumulative cash flow ≥ 0 (simple) and discounted | Agrees with the cumulative cash flow |
| Net profit | EBT − tax every operating year | Matches |
| Social insurance | Omani 15.5 % employer, capped at OMR 3,000/month salary; non-Omani 3 % | Matches |

## Omani rules re-checked against PwC Worldwide Tax Summaries (reviewed 7 Jul 2026)

- Depreciation: permanent buildings 4 % (doubled to 8 % for industrial use), heavy machinery, vehicles, furniture and software 33⅓ % pool, other machinery 15 % pool. The model uses these.
- **Fixed:** losses incurred during a tax-exempt period now carry forward without expiry, as PwC states. The model had limited this to losses in the first 5 exempt years (Deloitte wording). No published verdict changed.
- SEZ / free zone exemption: 10 years from the start of activity (RD 38/2025). The Executive Regulation (Decision 81/2026, in force 21 Sep 2026) allows two further 10-year renewals for special-nature activities such as heavy manufacturing, petrochemicals, green hydrogen and food security. The model keeps the 10-year base and does not assume renewals.
- Interest: only a 2:1 debt-to-equity limit on related-party loans; no EBITDA cap found. Bank project debt is fully deductible in the model.

## Database

- Every datapoint has at least one source, every source id used in the code exists, and every value was verified on or after 1 Nov 2026.
- Classes: 79 official, 60 market, 25 reference, 16 estimate. Estimates are labelled as such in the app.
- 15 sources are kept for the record but not referenced by any value (e.g. older zone pages). They do not affect results.

## Simplifications that remain (disclosed in the app)

- The tax shield in WACC uses the statutory 15 % even during exemption years (standard practice; slightly conservative).
- Nominal cash flows with 2 % price and cost escalation, discounted at a nominal WACC.
- Results are preliminary estimates for decision support, not certified engineering or investment assessments.
