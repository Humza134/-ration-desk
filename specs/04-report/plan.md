# Plan: Monthly Report

- Spec: [spec.md](spec.md)

## 1. Approach

Implement the existing report contract as a read-only calculation over the current family register and saved distribution history.
Validate the picker using the Karachi calendar and load the saved desk through the existing read path.
Build one masked report view for the selected month and use it for both rendering and CSV export.
Write and run all 24 criterion tests before changing implementation. Preserve the 181 passing baseline tests and verify the production build.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implement the report stub with the current signature and result fields. |
| `app/report-month.ts` | New | Derive the default month and validate month selections. |
| `app/report-storage.ts` | New | Read a saved snapshot and project a report view with masked family rows. |
| `app/report-csv.ts` | New | Create the selected-month CSV filename and UTF-8 contents from the masked view. |
| `app/report.tsx` | New | Render the picker and report, manage selection, and trigger the browser download. |
| `app/page.tsx` | Changed | Add a navigation link and mount the report while retaining existing sections and behaviors. |
| `tests/04-report-ui.test.tsx` | New | Picker, rendering, storage integration, and compatibility checks. |
| `tests/04-report.test.ts` | New | Report rule and saved-distribution calculations. |
| `tests/04-report-csv.test.ts` | New | Export content, valid selection changes, escaping, and privacy checks. |

Reuse `todayInKarachi`, `loadSnapshot`, `maskCnic`, `AREAS`, `ITEMS`, and `STOCK_ITEMS` from the existing modules. Before editing the Next.js entry point, read the relevant bundled Next.js guide as required by AGENTS.md.

## 3. Data

Keep the existing saved snapshot and storage key. Read registered families in registration order and use the date, registered CNIC, recorded area, and recorded quantities on successful distributions. For example, a saved Small distribution dated June 1, 2026 in Lyari contributes one served family in Lyari and quantities of 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, and 2 kg daal for June. A legacy snapshot with no history yields zero counts and consumption and still supplies the current eligible register.

Keep `MonthlyReport` unchanged. Its `notServed` identifiers are used internally to look up family names and apply the existing mask. The transient presentation data contains the selected month, aggregates, and only the name and masked CNIC for each listed family. Opening, changing, and downloading the report use the read path and require no storage migration or writes.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `todayInKarachi` / `validateReportMonth` | Current clock / supplied month | Karachi date for default month / validation result | Month picker, R22–R26. Validate a real year and month in YYYY-MM form and compare against the current Karachi month before loading or exporting. |
| `getMonthlyReport` | Existing month string | Existing `MonthlyReport` | R22. Filter by saved date year and month and count distinct registered CNICs. R23. Initialize all five areas and count by recorded area once per served family. R24. Initialize all five items and sum recorded quantities. R25. Return current eligible CNICs missing from the served set in registration order. |
| `loadReportView` | Existing storage reader and validated month | Transient report view | R22–R25. Read one snapshot through `loadSnapshot`, call `getMonthlyReport`, and use `getFamily` and `maskCnic` for presentation. Supply item labels and units from the existing definitions. R26 consumes that same view. |
| `buildReportCsv` | Valid report view | CSV text and filename | R26. Use the spec's eight columns and row types. Keep zero numeric values and omit phone, income, and full CNICs. Neutralize formula-like user text before CSV escaping, checking for formula triggers after leading whitespace or control characters. Use a text prefix for dangerous cells. Double embedded quotes and quote fields with commas, quotes, or line breaks. |
| `Report` and its download handler | Month selection and current report view | Rendered report and requested browser download | R22–R26. Clear invalid or stale views, gate the download on a valid current view, and download UTF-8 contents with the specified filename. Release the temporary browser download URL after triggering the download. |

## 5. Screens

Add a Monthly Report link alongside the existing home navigation. The report section shows a labelled month picker, selected month, total served, five area rows, five stock rows with units, and the current eligible unserved list with masked CNICs and the historical eligibility explanation. Show a clear empty-list message when appropriate. A valid zero-distribution month retains the zero rows and download. For invalid or future selections, show feedback, hide report values, and disable download until a valid selection has loaded.

## 6. Test plan

Use one named Vitest test per criterion. Use fictional data, a fixed clock for month boundaries, and the existing in-memory storage and static markup patterns. Exercise selection and download handlers with controlled inputs and a browser download stub. Check CSV field boundaries with a parser in the test harness and verify formula-trigger samples produce literal-text cells. During final verification, smoke-check formula samples in an available spreadsheet as well. For test-first execution, follow the repository's deferred screen lookup pattern or use a targeted assertion for pending entry points so missing implementation is visible without aborting test discovery.

| Test name | Checks criterion | Test file |
|---|---|---|
| MONTH-01 defaults to the Karachi month across a year boundary | MONTH-01 | `tests/04-report-ui.test.tsx` |
| MONTH-02 updates every section for past and current selections | MONTH-02 | `tests/04-report-ui.test.tsx` |
| MONTH-03 rejects a future month and blocks download | MONTH-03 | `tests/04-report-ui.test.tsx` |
| MONTH-04 clears stale values and blocks download for a blank month | MONTH-04 | `tests/04-report-ui.test.tsx` |
| MONTH-05 rejects malformed months and restores download for a valid month | MONTH-05 | `tests/04-report-ui.test.tsx` |
| R22-01 counts the first and last days of the selected month only | R22-01 | `tests/04-report.test.ts` |
| R22-02 separates calendar years and the December to January boundary | R22-02 | `tests/04-report.test.ts` |
| R22-03 counts a backdated leap-day issue in its recorded month | R22-03 | `tests/04-report.test.ts` |
| R22-04 counts only successful saved distributions in all aggregates | R22-04 | `tests/04-report.test.ts` |
| R23-01 includes all five saved distribution areas and zero counts | R23-01 | `tests/04-report.test.ts` |
| R24-01 sums recorded item quantities without counting stock receipts or other months | R24-01 | `tests/04-report.test.ts` |
| R24-02 shows zero totals with units and keeps download available | R24-02 | `tests/04-report-ui.test.tsx` |
| R25-01 includes only current eligible families without a selected-month collection | R25-01 | `tests/04-report.test.ts` |
| R25-02 shows later registrations in the historical report with the eligibility explanation | R25-02 | `tests/04-report-ui.test.tsx` |
| R25-03 matches distinct registered CNICs despite identical displayed masks | R25-03 | `tests/04-report-ui.test.tsx` |
| R25-04 lists masked eligible families in registration order in a zero-distribution month | R25-04 | `tests/04-report-ui.test.tsx` |
| R25-05 shows an empty unserved list message when all eligible families collected | R25-05 | `tests/04-report-ui.test.tsx` |
| R26-01 downloads the named CSV with eight headers and accurate selected-month rows | R26-01 | `tests/04-report-csv.test.ts` |
| R26-02 downloads eleven zero rows for the newly selected empty month | R26-02 | `tests/04-report-csv.test.ts` |
| R26-03 round-trips a family name with commas quotes and line breaks | R26-03 | `tests/04-report-csv.test.ts` |
| R26-04 exports formula-like names as literal cells including leading control characters | R26-04 | `tests/04-report-csv.test.ts` |
| R26-05 masks identifiers in the view and export and excludes phone and income | R26-05 | `tests/04-report-csv.test.ts` |
| COMPAT-01 reports and exports legacy data without distribution history or writes | COMPAT-01 | `tests/04-report-ui.test.tsx` |
| COMPAT-02 preserves saved data and existing desk workflows across reports downloads and refresh | COMPAT-02 | `tests/04-report-ui.test.tsx` |

## 7. Risks

- Browser-local dates can select the wrong month around midnight. Pin the clock in boundary tests and derive the default and upper limit from Karachi time.
- Incorrect filtering or use of stock balances could inflate report totals. Cover adjacent dates, leap day, year rollover, stock receipts, and refused and failed attempts.
- Masked identifiers can collide. Match by registered CNIC before masking and verify UI and CSV separately for sensitive data.
- CSV quoting controls field boundaries. Formula protection secures user-entered cells separately. Check both with fixtures that include line breaks, embedded quotes, and formula triggers preceded by controls.
- Month changes can leave stale report data available for export. Gate download on the validated selection and verify a valid-to-invalid-to-valid transition.
- Reporting must preserve saved data and existing workflows. Assert no storage writes, check slip continuity, and run the full baseline and report suite plus the production build.
