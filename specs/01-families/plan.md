# Plan: Families

- Spec: specs/01-families/spec.md
- Scope: R1–R10

## 1. Approach

Write one failing Vitest case per acceptance criterion before implementing Families. Keep registration, duplicate checks, eligibility, and masking in the existing business module. Use a separate browser adapter to rehydrate and save snapshots. Connect the form and family list to the adapter through the existing home route.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements the existing Families contract and owns per-desk state. |
| `lib/family-snapshot.ts` | New | Defines the internal snapshot shape and provides a read-only family projection for the adapter. |
| `app/families-storage.ts` | New | Loads and saves snapshots through an injected browser storage interface and returns masked list rows. |
| `app/families.tsx` | New | Contains the form, submission handling, outcome messages, and list. |
| `app/page.tsx` | Changed | Mounts the Families screen at the existing home route. |
| `tests/01-families.test.ts` | New | Covers registration rules through the public desk contract. |
| `tests/01-families-ui.test.tsx` | New | Covers form rendering, submission outcomes, masking, and refusal through the UI and adapter. |

## 3. Data

Use the existing `FamilyInput` fields: `name`, `cnic`, `phone`, `area`, `members`, and `income`. CNIC and phone stay strings to preserve formatting and leading zeros. Members and income enter the business module as numbers. A saved `Family` adds the existing `Status` value. For example, Nila Example in Lyari with two members and Rs 16,000 monthly income is stored with status `eligible`.

Internally, keep a collection of families per desk and use the validated full CNIC for lookup and duplicate detection. Store a serializable snapshot with a `families` collection inside the opaque `DeskData` contract. Rehydration and snapshot export copy records so callers and separate desks do not share mutable state. The internal snapshot reader provides the list projection without adding a method to `RationDesk`.

The adapter reads an app-specific localStorage key after client mount, parses its JSON, and passes the saved snapshot to `createRationDesk`. With no saved value, it opens a fresh desk. On submit, stage registration on a desk created from the saved state and persist the new snapshot only when registration succeeds. Publish the updated list and success result after the write succeeds. If storage cannot be read or written, surface the failure and retain the last working state without silently replacing stored data. The browser store is local to the current browser and origin.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `createRationDesk(saved?: DeskData): RationDesk` | Optional saved snapshot. | A desk with isolated state and the original methods. | R7, R10 |
| `registerFamily(input: FamilyInput): Result<{ status: Status }>` | Six registration values. | Success with status or failure with a clear error. | R1–R8, R10 |
| `getFamily(cnic: string): Family \| undefined` | Full CNIC. | Matching saved family or undefined. | R7, R10 |
| `getData(): DeskData` | No arguments. | A serializable snapshot of the desk. | R7, R10 |
| `maskCnic(cnic: string): string` | CNIC. | CNIC with its middle seven digits hidden. | R9 |
| Form submission and rendering | Raw form values and a registration result. | A saved status or a clear refusal message, with refreshed list rows on success. | R1–R10 |
| Browser storage adapter | Stored snapshot or candidate registration. | Loaded state, saved state on success, or the unchanged state on refusal. | R7–R10 |

Keep every existing export, method signature, and return type, including later-feature methods. Within registration, check the required name, exact CNIC and phone formats, area membership via `AREAS`, member count as an integer in 1–20, and income as whole rupees. Check for a duplicate CNIC before any write. After validation, divide income by members and compare with Rs 8,000 and Rs 12,000. Compare the exact quotient without rounding. Trim name, CNIC, and phone before validating and storing. Match the area exactly, accept nonnegative whole-rupee income with no business maximum, and return the first error in field order. Append a single family only on success. Return a failure without changing any saved records.

## 5. Screens

The home route presents all six labelled fields, uses `AREAS` for the area choices, and provides a registration action. Keep raw values long enough to distinguish missing income from nonnumeric input and avoid converting a blank value to zero. Pass validly parsed values to the business module and show its errors without echoing a full CNIC.

On success, show Eligible, Review, or Not eligible. For Review, indicate that a supervisor must check the case before ration is given. Show each saved family's name, status, and masked CNIC in the list. Keep full CNICs out of list markup, status text, and errors. Read the applicable Next.js guides before implementing the client boundary.

## 6. Test plan

Use the fictional fixture from the spec. Register each ID as a separate Vitest test whose name begins with that ID. For UI criteria, use React's server renderer for markup checks and exercise the same submit handler with an in-memory storage substitute. Check browser wiring and refresh manually. Confirm every new test fails for the missing behavior before implementation.

| Test name | Checks criterion | Test file |
|---|---|---|
| R1-a exposes the six registration fields | R1-a | tests/01-families.test.ts |
| R1-b saves and lists Nila Example | R1-b | tests/01-families.test.ts |
| R1-c refuses an empty name | R1-c | tests/01-families.test.ts |
| R2-a accepts the dashed CNIC | R2-a | tests/01-families.test.ts |
| R2-b refuses a six-digit middle group | R2-b | tests/01-families.test.ts |
| R2-c refuses a CNIC without dashes | R2-c | tests/01-families.test.ts |
| R3-a accepts an 11-digit phone starting with 03 | R3-a | tests/01-families.test.ts |
| R3-b refuses a 10-digit phone | R3-b | tests/01-families.test.ts |
| R3-c refuses a 12-digit phone | R3-c | tests/01-families.test.ts |
| R3-d refuses a phone starting with 04 | R3-d | tests/01-families.test.ts |
| R4-a saves Naya Nazimabad | R4-a | tests/01-families.test.ts |
| R4-b saves Orangi | R4-b | tests/01-families.test.ts |
| R4-c saves Korangi | R4-c | tests/01-families.test.ts |
| R4-d saves Lyari | R4-d | tests/01-families.test.ts |
| R4-e saves Malir | R4-e | tests/01-families.test.ts |
| R4-f refuses Example Colony | R4-f | tests/01-families.test.ts |
| R5-a saves 1 member | R5-a | tests/01-families.test.ts |
| R5-b saves 2 members | R5-b | tests/01-families.test.ts |
| R5-c saves 19 members | R5-c | tests/01-families.test.ts |
| R5-d saves 20 members | R5-d | tests/01-families.test.ts |
| R5-e refuses 0 members | R5-e | tests/01-families.test.ts |
| R5-f refuses 21 members | R5-f | tests/01-families.test.ts |
| R5-g refuses 2.5 members | R5-g | tests/01-families.test.ts |
| R6-a saves Rs 25,000 | R6-a | tests/01-families.test.ts |
| R6-b refuses fractional rupees | R6-b | tests/01-families.test.ts |
| R6-c refuses blank income as missing | R6-c | tests/01-families-ui.test.tsx |
| R6-d refuses unknown as nonnumeric | R6-d | tests/01-families-ui.test.tsx |
| R7-a refuses a duplicate and preserves the original family | R7-a | tests/01-families.test.ts |
| R8-a shows eligible at Rs 7,999.50 per person | R8-a | tests/01-families-ui.test.tsx |
| R8-b shows eligible at Rs 8,000 per person | R8-b | tests/01-families-ui.test.tsx |
| R8-c shows review at Rs 8,000.50 per person and indicates supervisor review | R8-c | tests/01-families-ui.test.tsx |
| R8-d shows review at Rs 11,999.50 per person | R8-d | tests/01-families-ui.test.tsx |
| R8-e shows review at Rs 12,000 per person | R8-e | tests/01-families-ui.test.tsx |
| R8-f shows not eligible at Rs 12,000.50 per person | R8-f | tests/01-families-ui.test.tsx |
| R9-a renders the family name, status, and masked CNIC | R9-a | tests/01-families-ui.test.tsx |
| R9-b renders a duplicate error without a full CNIC | R9-b | tests/01-families-ui.test.tsx |
| R10-a preserves the list and saved data after an invalid phone | R10-a | tests/01-families-ui.test.tsx |
| R10-b preserves the original eligible record after a duplicate | R10-b | tests/01-families-ui.test.tsx |
| R1-d saves a trimmed name | R1-d | tests/01-families.test.ts |
| R1-e refuses a spaces-only name | R1-e | tests/01-families.test.ts |
| R2-d saves a trimmed CNIC | R2-d | tests/01-families.test.ts |
| R3-e saves a trimmed phone | R3-e | tests/01-families.test.ts |
| R4-g refuses a lowercase area | R4-g | tests/01-families.test.ts |
| R6-e accepts zero income | R6-e | tests/01-families.test.ts |
| R6-f refuses negative income | R6-f | tests/01-families.test.ts |
| R6-g accepts a large whole income | R6-g | tests/01-families.test.ts |
| R7-b refuses a padded duplicate | R7-b | tests/01-families.test.ts |
| R10-c shows only the first validation error | R10-c | tests/01-families-ui.test.tsx |

For R10-a and R10-b, compare the list, original record, and stored snapshot before and after refusal, and assert that no storage write was attempted. In R1-b, reload through the adapter before checking the saved list to verify the snapshot round trip.

## 7. Risks

- The approved rules are recorded in spec section 7. Verify the approval tests fail before implementing the affected behavior in Task 10.
- Keep full identifiers out of visible output and use only fictional data for browser checks. localStorage retains the full identifiers required for lookup.
- Supervisor approval stays outside Feature 1.
- The UI test module is imported by the .test.ts suite so the existing Vitest include pattern collects it.
