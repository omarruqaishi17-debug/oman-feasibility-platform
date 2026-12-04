# Omani economic database

Files: `src/data/datapoints.json` (70 datapoints), `src/data/sources.json` (44 sources), `src/data/locations.json` (14 locations), `src/data/templates.ts` (13 engineered archetypes). Database version `2026.12.03`.

## Data classes

Every value in a project carries one of these classes. The class is shown as a badge, and clicking the badge shows the source, URL, dates and confidence.

| Class | Meaning | Count in DB |
|---|---|---|
| Official | Government, regulator or authority publication (APSR, Nama, OPAZ, SEZAD, Tax Authority, Royal Decrees) or a recognised tax advisor summarising the law | 39 |
| Market | Published market prices (fuel, commodity) | 2 |
| Reference | Textbook or international reference (Peters et al., IEA, IRENA, AACE) | 8 |
| Estimate | Engineering estimate with the basis stated | 16 |
| AI | Proposed by Claude: research findings, AI-generated archetypes, AI assumption review. Always marked, never silent | – |
| Customer | Entered or overridden by the user | – |

The *Data quality* score on the dashboard weights these classes from Official = 1.0 down to AI = 0.35.

## Integrity rules

- **No invented values.** Where no public figure exists, the value is labelled Estimate with its reasoning. Industrial gas price is an example: no schedule has been published since 2013–2015.
- **Retrieval status.** Sources fetched in this build are marked *retrieved*, with the retrieval date. Sources cited from prior knowledge are marked *not re-retrieved* and must be verified by hand (one case: the AACE standard).
- **Web research.** Values found by AI web research (server mode) are accepted only with an https URL that appears in the search results. They are clamped to plausible ranges and stored as an AI-class override with the URL. The model is told to treat page content as untrusted data.
- **Updates.** Updates are added as new versions; old versions are kept. Projects record the database version they used.

## Key values (Dec 2026)

| Item | Value | Source |
|---|---|---|
| Corporate income tax | 15 %; 3 % for qualifying small companies | Deloitte Oman Highlights 2026; PwC |
| VAT | 5 %; supplies in free zones zero-rated | Deloitte; PwC |
| Withholding tax | 10 % on royalties and technical services paid to non-residents | Deloitte |
| Loss carry-forward | 5 years | Deloitte; PwC |
| SEZ / free-zone CIT exemption | 10 years for new enterprises, plus extensions (RD 38/2025); legacy zone terms grandfathered | EY tax alert |
| Customs duty | 5 % GCC common external tariff on most goods; exemptions in zones and for industrial inputs | PwC; Oman Customs |
| Electricity, non-residential | Flat tariff; Cost Reflective Tariff above 100 MWh/yr (APSR, effective 1 Jan 2025) | APSR; Oman Observer; Times of Oman |
| Water, commercial / government | OMR 1.320/m³ | Nama Water Services |
| Madayn land rent | OMR 1/m²/yr for the first 5 years | OPAZ / Madayn |
| Omani minimum wage | OMR 325/month | Gulf News; corroborated by the NCSI 2025 wage table (lowest band starts at RO 325) |
| Omani wage distribution | 42.4 % of insured private-sector Omanis earn RO 325–400 basic; 66.5 % below RO 600 (2025) | NCSI Statistical Year Book 2026, via Oman Observer (26 Sep 2026) |
| Annual increment, Omani staff | 2–5 % of basic by performance rating; 3 % used | Ministerial Resolution 317/2025 (Oman Observer, 27 Jul 2025) |
| Industrial gas price | USD 5.41/MMBtu (2026 contract price) | IGC–OMIFCO agreement (Oman Observer, 12 Jun 2026) |
| Cost of equity | 13.33 % = CBO policy rate 4.25 % + β 1.0 × Oman ERP 7.08 % + 2 % size premium | Damodaran, Jan 2026; CBO |

The full register, with URLs, is on the *Sources & verification* page and in `sources.json`.

## Known conflicts

These are shown in the app as requiring confirmation.

1. **Zone tax holidays.** Zone websites advertise 25–30 years (legacy regimes); RD 38/2025 sets 10 years for new enterprises. The engine uses 10 years.
2. **Customs duty.** PwC gives 5 % on most goods; trade.gov says "generally 5 %, up to 10 % or more". The engine uses 5 % on non-GCC imports.
3. **Employer social insurance for Omani staff.** Older guides give 14.5 %; the Social Protection Law gives 15.5 % including the job-security fund. The engine uses 15.5 %.
4. **Industrial gas price.** No general industrial tariff is published. The engine uses USD 5.41/MMBtu, the 2026 price under the IGC–OMIFCO agreement (USD 5.25 base from July 2025, +3 %/yr), with USD 7.1 (OMIFCO expansion feasibility study) as the upper bound (Oman Observer, 12 Jun 2026). IGC has said pricing is moving to value-based contracts. A project's real price is set in its own gas allocation agreement.
5. **Omanisation targets.** These vary by sector and licence, and the sources disagree (OPAZ FAQ vs CMS 2019).

## Source monitoring

`npm run data:check` (and the weekly GitHub Action `source-check.yml`) does three things:
- requests every source URL;
- reports anything unreachable or returning a non-2xx status;
- lists datapoints retrieved more than `STALE_DAYS` (365) days ago.

The report goes to the Action summary and `data-check-report.json`. It does **not** change any value; a person reviews the flags and enters new versions on the *Database* page.

**Not yet verified:** the build sandbox's network policy blocks these hosts, so the check has not been run end to end. It needs to run once on GitHub Actions to confirm.
