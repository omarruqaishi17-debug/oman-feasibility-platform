# Design decisions and limitations

## Decisions

| # | Decision | Why |
|---|---|---|
| 1 | All numbers come from a deterministic TypeScript engine; AI only proposes inputs and explains results | Results are repeatable and auditable, and can be tested against textbook values. An LLM cannot be trusted to do the arithmetic. |
| 2 | Every input carries provenance (class, source, date, confidence); AI and customer values are kept apart (`overrides[key].by`) | Required by the brief, and essential for responsible AI use. The examiner can see exactly what the AI changed. |
| 3 | 13 engineered archetypes, plus AI-generated categories that inherit from the closest one | Gives credible mass balances and cost bases for common Omani sectors while still accepting any idea. AI categories are clearly labelled and score lower on data quality. |
| 4 | Factorial CAPEX (Peters, Timmerhaus & West ratio factors) with capacity exponents; AACE Class 4–5 accuracy shown | The standard method for preliminary design in the course. Real accuracy is shown instead of false precision. |
| 5 | Defaults are not frozen into a project; only customer and AI choices are stored | A database update flows into existing projects, and each project records the database version it used. |
| 6 | Data updates are versioned and reviewed by a person; the automatic job only checks links and flags stale data | Tariffs and tax rules have legal effect. Changing them automatically from scraped pages would risk silent errors or injected values. |
| 7 | Monte Carlo uses a fixed seed (20261208) | The same inputs always give the same P(NPV>0), which matters for grading and comparisons. |
| 8 | Zone tax holiday defaults to 10 years (RD 38/2025), not the 25–30 years advertised for legacy regimes | It is the newest law. Legacy terms are noted as requiring confirmation. |
| 9 | The Excel export rebuilds the model with native formulas | Users can audit and change it in Excel. It also gives a second, independent implementation to verify against. |
| 10 | Three run modes (Artifact, Node server, offline) with deterministic fallbacks | The demo works with no network or key; AI adds value when it is available. |
| 11 | Model `claude-opus-5-5` with server-side fallbacks, adaptive thinking, and the web-search tool for research | Best reasoning for classification and review; fallbacks keep the demo working if one model is unavailable. |
| 13 | Omani salaries escalate at the mandatory annual increment (3 %, MR 317/2025); expatriate salaries and other costs at general escalation | The increment is a legal obligation for Omani staff, so a single escalation rate understated labour cost growth. |
| 14 | Cost of equity from a CAPM build-up (CBO policy rate + β × Damodaran Oman ERP + size premium) | Replaces an unexplained 13 % estimate with a traceable formula; each component can be changed. |
| 15 | Gas price = latest disclosed Omani industrial contract price (IGC–OMIFCO 2026, USD 5.41/MMBtu) | No general tariff is published; a real 2026 contract price is more defensible than an estimate based on the 2013–2015 schedule. |
| 16 | The P&T total-product-cost sheet re-arranges the engine's costs and checks them against textbook ranges; it does not change them | Plant overhead is modelled as a % of labour because HSE, lab and admin staff are listed explicitly in the staffing; the lumped P&T factor (50–70 % of labour + maintenance) would double-count them. The check flags this openly. |
| 17 | The assistant's web search is limited to an allow-list of trusted domains and always cites sources | Prevents answers from unreliable sites and reduces exposure to injected instructions; the database is searched first. |
| 18 | Visual design: original logo (process columns rising before a coastal sun), Inter + IBM Plex Sans Arabic bundled into the build, 15 px body text, navy sidebar on stone-white pages; chart colours unchanged | Readability and a professional look without touching content or numbers. Fonts are bundled so the single-file and offline builds look the same; the chart palette was already checked for colour-vision deficiency. The logo avoids national emblems so it cannot be mistaken for an official mark (`docs/brand/logo-mark.svg`). |
| 19 | Menu grouped by the user's question (Start, Your result, Money, Market & location, Plant design, Data & settings), a 5-step journey bar, an illustrated home page and a phone tab bar; public site on GitHub Pages | A first-time user can find their way without help; no page or content was removed. The static site needs no server or key, so it can be shared openly; AI features stay server-side (no keys in the browser). |
| 20 | Free AI provider: Google Gemini (AI Studio free tier) behind the same server API; Claude stays optional | The owner chose a no-cost route. The adapter (`server/gemini.mjs`) keeps the page unchanged. Google Search grounding cannot be restricted to domains, so the server keeps only citations from the trusted list. On the free tier Google may use prompts to improve its products – the chat says so. If the key's tier does not allow search, the server reports research as unavailable and the assistant answers from the cited database; it never presents an ungrounded answer as web research. |
| 21 | By-products section on the dashboard and in the report: each by-product is marked sellable and counted, sellable once a buyer is found (shown as potential, not counted), or not sellable. Oxygen market value from Energiforsk 2023 (EUR 80–100/t), converted at the ECB rate of 17 Nov 2026 and the OMR peg. | A by-product without a signed buyer must not raise the base case; the user can choose to count it, and Undo restores the default. |
| 22 | "Night port" glass theme and "Ascent" logo (three chevrons; replaced the Rising sail mark on request), dark by default; light mode kept. Content, figures and menus unchanged. | Requested by the project owner from reference designs (cinematic hero, glass pill navigation, light display type). |
| 12 | Honest negative verdicts (ammonia, SWRO, greenhouse) are kept and explained, not tuned away | A feasibility tool that always says "feasible" is useless. Each verdict comes with what would have to change. |

## Limitations

- **Accuracy.** Estimates are screening-level (AACE Class 4–5, about −30 % / +50 %). Equipment costs come from scaled references, not quotations.
- **Prices.** Prices for many products are estimates. Examples: green ammonia offtake, and greenhouse farm-gate prices. There is no current public industrial gas price in Oman.
- **Tax.** The tax engine models CIT, the 3 % small-company rate, 5-year loss carry-forward, zone holidays, VAT (recoverable and non-recoverable) and customs. It flags but does not model withholding tax on payments abroad, the 30 % interest-deductibility limit, the Pillar Two domestic minimum tax and Omanisation obligations.
- **Engineering.** The engineering pages are preliminary. Mass and energy balances are per-unit factors, not a process simulation (no Aspen or HYSYS). The PFD and layout are indicative.
- **Locations.** Location scores for labour, infrastructure and similar factors are expert judgements with stated reasons, not survey data.
- **Arabic.** The Arabic translation covers navigation and the main labels. Long explanations and reports are in English.
- **Live research and internet search in the assistant.** They need the server and Anthropic credentials (paid API usage). The Artifact viewer has no internet access, so there the assistant answers from the cited database and the project results.
- **Operator correlation.** Turton's correlation is for fluid/solid chemical plants; it is shown as a check for process and water plants only, and equipment counts come from the archetype PFD.
- **Source monitoring.** The weekly check has not been run end to end, because the build sandbox blocks outbound requests to these sites. Run it once on GitHub Actions.
- **Verdicts.** The feasibility classification is decision support. It is not investment advice, a bankable feasibility study or a tax opinion.
