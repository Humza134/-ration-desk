# Plan: Distribution Day

- Spec: specs/03-distribution/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Write all 34 named acceptance tests and verify their expected failures before changing application code. Apply validation and distribution rules in the desk domain, reusing the current family records, package definitions, and stock reduction helper. Extend the existing browser snapshot with successful distributions and keep each save atomic. Add the Distribution Day form and slip alongside Families and Stock, with stock refreshed after a successful save.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implement the existing distribution operation and restore and serialize successful distributions. |
| `lib/distribution-date.ts` | New | Share Asia/Karachi date handling between the domain and form. |
| `lib/stock.ts`, `lib/family-snapshot.ts` | Reused | Supply package mapping, atomic stock reduction, stock metadata, and family data and masking. |
| `app/distribution-storage.ts` | New | Load the shared desk, submit a distribution, and expose slip details after a successful save. |
| `app/families-storage.ts`, `app/stock-storage.ts` | Reused | Keep the existing snapshot key, save path, and stock view loading. |
| `app/distribution.tsx` | New | Render the form, first-error feedback, and numbered slip. |
| `app/page.tsx` | Changed | Mount Distribution Day and refresh the existing stock view after success while preserving Families and Stock. |
| `tests/03-distribution.test.ts` | New | Exercise the existing desk contract with a controlled clock and isolated snapshots. |
| `tests/03-distribution-ui.test.tsx` | New | Exercise the form, browser save and reload behavior, stock warnings, and slip rendering. |

## 3. Data

Keep the existing `ration-desk-data` snapshot and its `families` and `stock` fields. Add an array of successful distributions in issue order. Each record holds the registered CNIC, distribution date, head-of-family name, area, slip number, package name, and five issued quantities. For example, an April 30, 2026 record for Nila Example in Lyari would hold slip `RD-000001`, Small, and quantities 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, and 2 kg daal. Mask the CNIC in view data. Restore legacy snapshots with empty distribution history and keep the existing defaults for legacy stock data.

Check saved collections by CNIC and the submitted date's year and month. Derive the next slip number from the saved issue sequence, independent of the dates entered. Keep the history isolated to its desk and copy it when reading or exporting a snapshot. Reload the latest snapshot for each browser submission. Save the changed stock and distribution history with one write through the existing adapter. Publish the slip and update the stock display only after that write succeeds. Family and stock writes continue to carry forward the full snapshot.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| Existing `distribute(cnic, date)` | CNIC and distribution date strings | Existing `Result<{ slip: string; package: Record<Item, number> }>` | **R16–R21.** Apply the spec's first-error order, stage the complete stock reduction, then record a single success with the next slip number. |
| Existing family lookup and saved status | Normalized CNIC | Existing family or no match, and saved eligibility status | **R17, R16.** Check registration first, then distinguish Review and Not eligible. |
| Shared date helper and desk history lookup | Current time, submitted date, and normalized CNIC | Karachi calendar date, date validation outcome, and matching collection if present | **R18.** Use Asia/Karachi for today and the submitted calendar date for the year-month comparison. |
| Existing `packageForMembers` and `reduceStock` | Registered member count, five balances, and package quantities | Existing package definition and reduction result | **R19, R20.** Use the shared package and test sufficiency in stock order. Supply shortage details using existing item metadata and apply the complete reduction only on success. |
| Existing `createRationDesk(saved?)` and `getData()` | Optional saved desk snapshot | Existing `RationDesk` and opaque `DeskData` | **R18, R20, R21.** Restore and round-trip saved history, stock and families. Preserve slip issue order. |
| Distribution submission adapter using existing `saveDeskChange` | Storage, raw CNIC, and date | Save error or saved slip view data | **R16–R21.** Load the latest snapshot, call the existing domain operation, and expose the slip only after a successful save. Project its CNIC with existing `maskCnic`. |
| Existing stock read and display functions | Saved snapshot and loaded balances | Existing balances, low-stock items, and rendered warning labels | **R20.** Reload after successful distribution and use the existing warning thresholds and units. |

Keep all existing names, parameters, and return types. Feature 4's report operation remains outside this plan.

## 5. Screens

Add a Distribution Day section linked from the home navigation. It presents CNIC and distribution date fields, defaults the date to today in Karachi, and submits to the distribution adapter. Show one applicable error on refusal and keep the current stock view intact. After a successful save, show the numbered slip with date, family name, area, masked CNIC, package, and all five quantities with units. Reload the adjacent stock view after a successful save and from storage on refresh. Keep the existing Families form and list, Stock form, package reference, and dedicated Stock page available.

## 6. Test plan

Use the existing Vitest harness, synthetic family data, a fixed clock for date-sensitive cases, and injected browser storage for saves and failure simulation. Re-create the desk or remount the relevant view from the same saved snapshot to check refresh behavior. On every refusal or failed save, verify that the pre-submission snapshot and next slip number are unchanged and no success slip is returned or displayed. Verify unchanged warning output where rendered. Each row is one individually named test.

| Test name | Checks criterion | Test file |
|---|---|---|
| R16-a issues ration at the eligibility income limit | R16-a | tests/03-distribution.test.ts |
| R16-b refuses a family in review with the supervisor message | R16-b | tests/03-distribution.test.ts |
| R16-c refuses a not-eligible family | R16-c | tests/03-distribution.test.ts |
| R17-a refuses an unregistered CNIC | R17-a | tests/03-distribution.test.ts |
| R17-b requires a CNIC when the field contains only spaces | R17-b | tests/03-distribution.test.ts |
| R17-c refuses a malformed CNIC without echoing it | R17-c | tests/03-distribution.test.ts |
| R17-d reports the malformed CNIC before the missing date | R17-d | tests/03-distribution.test.ts |
| R17-e reports the invalid date before the unregistered CNIC | R17-e | tests/03-distribution.test.ts |
| R18-a blocks a same-month duplicate after reloading and trimming the CNIC | R18-a | tests/03-distribution.test.ts |
| R18-b allows collection across a calendar month boundary | R18-b | tests/03-distribution.test.ts |
| R18-c allows collection across a calendar year boundary | R18-c | tests/03-distribution.test.ts |
| R18-d blocks a backdated duplicate using an older collection | R18-d | tests/03-distribution.test.ts |
| R18-e allows two distinct CNICs with the same family name to collect | R18-e | tests/03-distribution.test.ts |
| R18-f defaults the form to the Karachi date across local midnight | R18-f | tests/03-distribution-ui.test.tsx |
| R18-g accepts a past leap day and shows that date on the slip | R18-g | tests/03-distribution-ui.test.tsx |
| R18-h accepts the current Karachi date | R18-h | tests/03-distribution.test.ts |
| R18-i rejects a future date | R18-i | tests/03-distribution.test.ts |
| R18-j requires a distribution date | R18-j | tests/03-distribution.test.ts |
| R18-k rejects a nonexistent date | R18-k | tests/03-distribution.test.ts |
| R18-l reports the duplicate before the stock shortage | R18-l | tests/03-distribution.test.ts |
| R19-a issues Small for one member | R19-a | tests/03-distribution.test.ts |
| R19-b issues Small for four members | R19-b | tests/03-distribution.test.ts |
| R19-c issues Large for five members | R19-c | tests/03-distribution.test.ts |
| R19-d issues Large for twenty members | R19-d | tests/03-distribution.test.ts |
| R19-e refuses the whole package when oil is one litre short | R19-e | tests/03-distribution.test.ts |
| R19-f reports rice first when rice and daal are short | R19-f | tests/03-distribution.test.ts |
| R20-a deducts exact stock and shows all items out of stock | R20-a | tests/03-distribution-ui.test.tsx |
| R20-b updates balances and warnings immediately and after refresh | R20-b | tests/03-distribution-ui.test.tsx |
| R20-c preserves saved data and the next slip number on failed save and retry | R20-c | tests/03-distribution-ui.test.tsx |
| R20-d preserves legacy data and existing Families and Stock workflows | R20-d | tests/03-distribution-ui.test.tsx |
| R21-a renders the first slip with family area and a masked CNIC | R21-a | tests/03-distribution-ui.test.tsx |
| R21-b keeps the next slip number available after refusal | R21-b | tests/03-distribution.test.ts |
| R21-c continues slip numbering after year rollover and desk reload | R21-c | tests/03-distribution.test.ts |
| R21-d issues consecutive slip numbers for same-day distributions | R21-d | tests/03-distribution.test.ts |

## 7. Risks

- **Spec review is pending.** The spec is committed at `c6be701` and both copies say **Draft**. Start test writing after the spec is **Checked** and that status is committed.
- **Time zone and backdating.** Use a fixed clock around Karachi midnight, validate whether the submitted date exists, and compare its year and month against the entire saved history for the CNIC.
- **Partial stock changes and skipped slips.** Stage the reduction and history together, then test a failed write and retry against the same persisted snapshot.
- **Compatibility and privacy.** Verify the full snapshot survives writes from all three workflows. Check that only the masked CNIC reaches rendered slips and feedback.
