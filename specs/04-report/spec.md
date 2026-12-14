# Spec: Monthly Report

- Feature: 04 Monthly Report (R22–R26)
- Status: Checked

## 1. Goal

Volunteers and supervisors can see how many families received ration in a selected calendar month, how many were served in each area, how much stock was issued, and which currently eligible families did not collect. They can download the same report as a CSV.

## 2. User stories

- As a volunteer, I want to select a month and see the total served and the area breakdown so I can report how many families received ration.
- As a volunteer managing stock, I want to see the amount issued for each item so I can account for the month's consumption.
- As a supervisor, I want to identify currently eligible families with no collection in the selected month while keeping their CNICs masked.
- As a supervisor, I want to download the selected report so I can review its figures in a spreadsheet.

## 3. Rules

- **Month picker.** Provide a labelled month-and-year picker. Default to the current calendar month in Asia/Karachi. Accept valid past months and the current month, including months with no distributions. Reject future, missing, and invalid month selections. Explain the problem, suppress report values for an invalid selection, and disable CSV download until a valid month is selected. Display the selected month and use it for every section and the download.
- **R22 — Families served.** Count distinct registered CNICs with successful saved distributions dated within the selected calendar month, inclusive of its first and last days. Use the year and month of the saved distribution date under the existing Asia/Karachi calendar convention, including for backdated distributions. Exclude refused attempts, failed saves, and records from other months or years.
- **R23 — Families served by area.** Count served families by the area recorded on the successful distribution. Show Naya Nazimabad, Orangi, Korangi, Lyari, and Malir, including zero counts. The five area counts sum to the total served for valid saved distribution history.
- **R24 — Stock consumed.** Sum the quantities recorded on successful distributions in the selected month. Show flour, rice, sugar, and daal in kg and oil in litres, including zeros. Stock additions and current balances do not enter the calculation.
- **R25 — Eligible families not served.** Start with the current family register and include families whose current status is Eligible and whose registered CNIC has no successful saved distribution in the selected month. Exclude Review and Not eligible. List the head-of-family name and masked CNIC in registration order. Label the list “Currently eligible families with no recorded collection in [month]” and explain that historical reports may include families registered after that month because registration dates and eligibility history are unavailable.
- **CNIC privacy.** Wherever a CNIC appears in the report or download, show the first five digits, seven asterisks, and the final digit with the two dashes, as in `42101-*******-1`. Use the registered CNIC to match collections before applying the display mask.
- **R26 — CSV download.** Download a UTF-8 CSV named `ration-desk-report-YYYY-MM.csv` using the selected month. Use the eight columns below in order. Include one total row, five area rows, five stock rows, and one row per unserved family in the displayed order. Repeat the selected month in each row, leave inapplicable cells blank, and export numeric zeros as zero. Use the same values as the displayed report. Apply CSV escaping so commas, double quotes, and line breaks in a family name stay in one cell and are preserved when parsed. Export user-entered text as literal text in spreadsheets, including formula-like text beginning with `=`, `+`, `-`, or `@` and attempts using leading whitespace or control characters. Exclude full CNICs, phone numbers, and income.
- **Empty results.** A valid month with no distributions shows zero served, five zero area counts, and five zero stock totals with units. Evaluate the unserved list independently. If that list is empty, show a clear empty message and export zero unserved-family rows. Keep the CSV available for valid months with zero distributions.
- **Compatibility.** Reporting and downloading are read-only. Preserve all existing Families, Stock, and Distribution behavior and saved data, including registration and validation, statuses, balances and warnings, history, slips, and the slip sequence. Older saved data without distribution history has an empty history. Preserve existing function names, inputs, and return types, including `getMonthlyReport(month: string): MonthlyReport` and the registration order of its returned CNIC list.

| CSV column | Contents |
|---|---|
| Month | Selected month in `YYYY-MM` form on every row |
| Row type | `Total`, `Area`, `Stock`, or `Unserved family` |
| Area | Area name on area rows |
| Item | Item name on stock rows |
| Unit | `kg` or `litres` on stock rows |
| Value | Numeric count or quantity on total, area, and stock rows |
| Head of family | Head-of-family name on unserved-family rows |
| Masked CNIC | Masked CNIC on unserved-family rows |

## 4. Acceptance criteria

Each criterion uses independent saved data and fictional families. The dates in each example are selectable unless the criterion specifies otherwise.

| ID | Given | When | Then |
|---|---|---|---|
| MONTH-01 | It is January 1, 2027 at 12:15 a.m. in Karachi and December 31, 2026 in the browser's local time. | The volunteer opens Monthly Report. | The labelled picker defaults to January 2027 and the report identifies that month. |
| MONTH-02 | The current month in Karachi is June 2026, with one family served in May and two in June. | The volunteer selects May 2026 and then June 2026. | Both months are accepted. The report identifies each selection and updates every section to that month, showing totals of 1 and 2 respectively. |
| MONTH-03 | The current month in Karachi is June 2026. | July 2026 is supplied to the month picker. | The selection is rejected, the report explains that future months are unavailable, and no report values or CSV download are available for that selection. |
| MONTH-04 | A valid June 2026 report is displayed. | The volunteer clears the month selection. | The report asks for a valid month, hides the previous values, and disables CSV download. |
| MONTH-05 | A valid June 2026 report is displayed. | The month value supplied is `2026-13` or `June`. | The report rejects each invalid value, provides feedback, and disables CSV download. Selecting June 2026 again restores the report and download. |
| R22-01 | Four distinct families collected on May 31, June 1, June 30, and July 1, 2026. | The volunteer selects June 2026. | The total is 2, from the June 1 and June 30 records. |
| R22-02 | Successful distributions are saved for December 31, 2025, January 1, 2026, and December 1, 2026. | The volunteer selects December 2025. | The total is 1, from the December 31, 2025 record. |
| R22-03 | A successful distribution recorded in March 2028 has a saved distribution date of February 29, 2028. | The volunteer views February and then March 2028. | The distribution contributes to February only. |
| R22-04 | June has one successful saved distribution, one refused attempt, and one attempt that failed to save. | The volunteer selects June. | The total served is 1, and the area and stock figures reflect only the saved distribution. |
| R23-01 | June has one distribution saved in Lyari and one saved in Orangi. | The volunteer selects June. | Naya Nazimabad shows 0, Orangi 1, Korangi 0, Lyari 1, and Malir 0. The counts sum to 2. |
| R24-01 | June contains one Small and one Large distribution. July contains another Large distribution, and the desk received 100 kg of flour in June. | The volunteer selects June. | Consumption is 30 kg flour, 15 kg rice, 6 kg sugar, 6 litres oil, and 6 kg daal. |
| R24-02 | August is in the past, has no saved distributions, and the desk has positive stock balances. | The volunteer selects August. | The total and all five area counts are zero, all five item quantities show zero with their units, and CSV download is available. |
| R25-01 | One currently eligible family collected in June, a second currently eligible family collected only in May, one family is in Review, and one is Not eligible. | The volunteer selects June. | Only the second eligible family appears in the unserved list. |
| R25-02 | A currently eligible family registered in July and has no June distribution. Saved family records have no registration dates or eligibility history. | The volunteer selects June. | The family appears in the list based on the current eligible register, and the report explains why historical reports may include families registered after the selected month. |
| R25-03 | Two eligible families have the same name and display mask, `42101-*******-1`, but have distinct registered CNICs. Only the first collected in June. | The volunteer selects June. | The total served is 1, and only the second family is unserved. The report displays its masked CNIC and contains no full CNIC. |
| R25-04 | Two currently eligible families registered in a known order and have no distributions in August. | The volunteer selects August. | Both families appear in registration order with masked CNICs even though the total served is zero. |
| R25-05 | Every currently eligible family collected during June. | The volunteer selects June. | The report shows a clear empty message for the unserved list. |
| R26-01 | June 2026 shows 2 served, 1 each in Lyari and Orangi, consumption from one Small and one Large package, and one unserved family. | The volunteer downloads the report. | The file is named `ration-desk-report-2026-06.csv` and has the eight specified headers in order. Its 12 data rows all identify June 2026 and contain the displayed total, five area values, five item quantities with units, and unserved family. The three zero area counts are numeric zeros. |
| R26-02 | The volunteer has viewed June and then selected August, which has no distributions and no currently eligible unserved families. | The volunteer downloads the report. | The file identifies August and contains 11 data rows with a zero total, five zero area counts, and five zero item quantities. It contains no unserved-family rows or June values. |
| R26-03 | An unserved family's head-of-family name contains a comma, double quotes, and a line break. | The volunteer downloads the report and reads it with a CSV parser. | The exact name occupies one cell in one family row, and the remaining fields stay in their specified columns. |
| R26-04 | Unserved families have names beginning with formula triggers such as `=1+1`, `+1+1`, `-1+1`, or `@SUM(1,1)`, including an example with a leading control character before the formula. | The volunteer opens the downloaded CSV in a spreadsheet. | The user-entered values are treated as literal text. No formula is evaluated and no extra cell or row is introduced by the input. |
| R26-05 | An unserved family's saved record contains a full CNIC, phone number, and income. | The volunteer views the report and downloads its CSV. | The UI and CSV show the same masked CNIC, neither contains the full CNIC, and the CSV contains no phone or income fields or exported values for them. |
| COMPAT-01 | Older saved desk data contains family registrations and stock balances without distribution history. | The volunteer opens the report and downloads a valid month. | The report and CSV show zero served and zero consumption, derive the unserved list from saved eligible families, and leave saved data intact. |
| COMPAT-02 | The desk has saved family registrations, balances, warnings, and distributions through slip `RD-000002`. | The volunteer views several months, downloads a CSV, and refreshes. | Reporting performs no writes to saved desk data. Registrations, stock, history, and slips are preserved. Existing registration and validation, stock additions and warnings, and distribution safeguards still work. The next valid distribution receives `RD-000003`. |

## 5. Edge cases

- Months that share a name across calendar years use separate distributions. The first and last dates of each month count within that month.
- A backdated February 29 distribution belongs to February of its recorded year.
- A zero-distribution month may have unserved families. A month with no unserved families still exports its total, area, and stock rows.
- Two different registered CNICs may have the same display mask. Their collection status is evaluated independently.
- Clearing the picker or supplying an invalid value blocks export of the previously displayed report.
- Commas, quotes, and line breaks affect CSV field boundaries. Formula-like text must remain literal even after the CSV opens in a spreadsheet.

## 6. Not included

- Family editing or deletion, a supervisor approval workflow, or reconstruction of historical registration dates or eligibility.
- Changes to existing stock, package, distribution, or slip rules.
- Printing, SMS, WhatsApp, and change-card requirements.

## 7. Questions and client answers

No client answers are recorded for Feature 4. The following decisions were approved by the developer.

| Topic | Developer-approved decision |
|---|---|
| Historical eligibility | Use the current eligible register. Explain that historical reports may include families registered later because registration dates and eligibility history are unavailable. |
| Report month | Default to the current month in Asia/Karachi. Accept valid past and current months, reject future and invalid selections, and disable CSV download while the selection is invalid. |
| CSV scope and format | Use `ration-desk-report-YYYY-MM.csv` with the eight columns specified in section 3. Include the total, all five area counts, all five stock quantities, and eligible unserved families. Retain zeros and preserve commas, quotes, and line breaks within names. |
| Privacy and spreadsheet safety | Mask CNICs in the UI and CSV. Exclude phone numbers and income from the CSV. Prevent formula injection from exported user-entered text. |
| Compatibility | Keep reporting and downloading read-only. Preserve existing function signatures, workflows, and saved data. |

## 8. Change log

- v1 (2026-12-13) — Proposed Monthly Report specification for review.
- v2 (2026-12-13) — Recorded developer-approved eligibility, month-selection, export, privacy, and read-only behavior. Expanded acceptance criteria for boundaries, empty reports, CSV accuracy, and compatibility. Status remains Draft for manual review.
