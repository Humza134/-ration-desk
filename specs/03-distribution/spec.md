# Spec: Distribution Day

- Feature: 03 Distribution Day (R16–R21)
- Status: Checked

## 1. Goal

Volunteers issue complete ration packages to registered, eligible families, prevent repeat collection in the same calendar month, and confirm each successful distribution with a numbered slip. Stock balances and warnings reflect what was issued.

## 2. User stories

- As a volunteer, I want to enter a family's CNIC and distribution date so I can check whether the family can receive ration.
- As a volunteer, I want the desk to select the package for the registered family size and check all five stock items so I can issue the complete package.
- As a volunteer, I want a clear refusal message or a numbered slip with the distribution details so I can explain the outcome.
- As a volunteer, I want to see the updated stock balances and warnings after a successful handout so I can tell what needs replenishment.

## 3. Rules

The **Distribution Day** form provides a **CNIC** field, a **Distribution date** field, and a **Distribute ration** action. Trim surrounding whitespace from the CNIC and apply the existing dashed format of 5, 7, and 1 digits. Mask CNICs in displayed records, slips, and messages using the existing format, such as `42101-*******-1`. Default the date to today in Asia/Karachi. Accept a valid calendar date on or before today in Asia/Karachi. Refuse missing, invalid, or future dates.

- **R16. Eligibility.** Only registered families with status **Eligible** can receive ration. Refuse families in **Review** and **Not eligible** with distinct messages.
- **R17. Registration.** Find the family by its submitted CNIC before evaluating the family's eligibility. Refuse a CNIC with no matching registration.
- **R18. Monthly collection.** Allow one successful distribution per registered CNIC per calendar month in Asia/Karachi. Use the submitted distribution date's year and month, including for past dates, and check all saved successful distributions for that family in that month.
- **R19. Package and availability.** Select the package automatically from the registered member count. Check all five current stock balances at submission. A balance equal to the required amount is sufficient. A shortage in any item causes the entire distribution to be refused and leaves all saved data unchanged.
- **R20. Stock deduction.** On success, save the distribution and deduct the five package quantities together. A refused distribution or failed save leaves family records, all five stock balances, existing slips, and distribution history unchanged. Show updated balances and warnings after a successful distribution, including after a refresh.
- **R21. Slip.** Start at `RD-000001` and advance the sequence by one after each successful distribution. Keep the sequence across months, years, and browser refreshes. Refusals and failed saves leave the next number available. Display one slip after a successful save, showing the slip number, distribution date, head-of-family name, family area, masked CNIC, package name, and all five issued quantities with units. Keep the assigned number and distribution details with the saved record.

| Package | Registered members | Flour (kg) | Rice (kg) | Sugar (kg) | Oil (litres) | Daal (kg) |
|---|---:|---:|---:|---:|---:|---:|
| Small | 1–4 | 10 | 5 | 2 | 2 | 2 |
| Large | 5–20 | 20 | 10 | 4 | 4 | 4 |

**Stock warnings.** Keep the existing thresholds of 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, and 2 kg daal. Show **Out of stock** at zero and **Low stock** at a positive balance strictly below the threshold. At or above the threshold, the warning is blank. Refusals and failed saves leave warnings unchanged.

**Validation and feedback.** Show one message for the first applicable validation error in the order below. If several items are short, report the first in stock order: flour, rice, sugar, oil, daal.

| Order | Condition | Message |
|---|---|---|
| 1 | Missing or malformed CNIC | “Enter the family's CNIC.” or “Enter a CNIC with 5 digits, a dash, 7 digits, a dash, and 1 digit.” |
| 2 | Missing, invalid, or future date | “Enter a distribution date.”, “Enter a valid distribution date.”, or “Distribution date cannot be in the future.” |
| 3 | Unregistered CNIC | “This CNIC is not registered.” |
| 4 | Family in review or not eligible | “This family needs a supervisor's review before receiving ration.” or “This family is not eligible to receive ration.” |
| 5 | Duplicate collection | “This family has already collected ration for that month.” |
| 6 | Insufficient stock | Identify the item, package, required quantity, and available quantity with units. For example, “Not enough oil for the Small package. Required 2 litres, available 1 litre.” |

If a validated distribution cannot be saved, show “Distribution could not be saved. No ration was recorded and stock was unchanged.” A refusal or failed save produces no success slip.

**Compatibility.** Preserve every existing function name, input, and return type. Preserve existing Families and Stock functionality and saved data, including registration and validation, eligibility statuses, family listing and CNIC masking, stock additions, stock warnings, and the package reference. Existing desk data without distribution history starts with an empty history.

## 4. Acceptance criteria

Each criterion starts with its own saved data. Unless specified, the family is registered and eligible, has no prior collection, the date is permitted, and stock is sufficient. Stock tuples follow package-table order and units. Every refusal or failed save below leaves all saved data and stock warnings unchanged, produces no slip, and leaves the next slip number available.

| ID | Given | When | Then |
|---|---|---|---|
| R16-a | A two-member family earns Rs 16,000 per month. | The volunteer submits a valid distribution. | The distribution succeeds for the family at the Rs 8,000 per-person eligibility limit. |
| R16-b | A two-member family earns Rs 24,000 per month and is in Review. | The volunteer submits a distribution. | The app refuses it with the supervisor review message. |
| R16-c | A two-member family earns Rs 24,001 per month and is Not eligible. | The volunteer submits a distribution. | The app refuses it with the not-eligible message. |
| R17-a | A correctly formatted CNIC has no matching registration. | The volunteer submits it with a permitted date. | The app shows the unregistered CNIC message. |
| R17-b | The CNIC field contains only spaces. | The volunteer submits the form. | The app shows the required-CNIC message. |
| R17-c | The submitted CNIC has six digits in the middle group. | The volunteer submits the form. | The app shows the format error without echoing the CNIC. |
| R17-d | The CNIC is malformed and the date is missing. | The volunteer submits the form. | Only the CNIC format error appears. |
| R17-e | A well-formed CNIC is unregistered and the date is February 29, 2026. | The volunteer submits the form. | Only the invalid-date error appears. |
| R18-a | A family collected successfully on January 1, 2026, and its record is saved. | After refreshing, the volunteer enters the same CNIC with surrounding spaces and submits January 31, 2026, on or after that date. | The app refuses the duplicate and preserves the original collection and slip. |
| R18-b | A family collected on November 30, 2026. | The volunteer submits another collection for December 1, 2026, on or after that date. | The December distribution succeeds. |
| R18-c | A family collected on December 31, 2026. | The volunteer submits another collection for January 1, 2027, on or after that date. | The January distribution succeeds. |
| R18-d | A family has saved distributions for January and February 2026. | The volunteer attempts a backdated distribution for another day in January 2026. | The January record blocks the duplicate even though the family's most recent distribution is in February. |
| R18-e | Two eligible families share the same head-of-family name and have different CNICs. One has already collected this month. | The second family requests ration. | The second family can collect. |
| R18-f | It is January 1, 2027, at 12:15 a.m. in Karachi, while the browser's local date is December 31, 2026. | The volunteer opens the Distribution Day form. | It offers a CNIC field and a Distribute ration action and defaults the date to January 1, 2027. |
| R18-g | Today at the Karachi desk is March 1, 2028. | The volunteer submits February 29, 2028, as the distribution date. | The valid past date is accepted and the slip shows February 29, 2028. |
| R18-h | Today at the Karachi desk is December 13, 2026. | The volunteer submits December 13, 2026. | Today's date is accepted. |
| R18-i | Today at the Karachi desk is December 13, 2026. | The volunteer submits December 14, 2026. | The app shows the future-date error. |
| R18-j | The date field is empty. | The volunteer submits the form. | The app shows the required-date error. |
| R18-k | A volunteer supplies February 29, 2026. | The distribution is submitted. | The app shows the invalid-date error because that day does not exist. |
| R18-l | A family already collected in the requested calendar month and stock is also short. | The volunteer submits another distribution. | Only the duplicate-collection message appears. |
| R19-a | The family has 1 member. | The volunteer submits the distribution. | The desk selects Small and issues **10, 5, 2, 2, 2**. |
| R19-b | The family has 4 members and either package is in stock. | The volunteer submits the distribution. | The desk selects Small and issues **10, 5, 2, 2, 2**. |
| R19-c | The family has 5 members and either package is in stock. | The volunteer submits the distribution. | The desk selects Large and issues **20, 10, 4, 4, 4**. |
| R19-d | The family has 20 members. | The volunteer submits the distribution. | The desk selects Large and issues **20, 10, 4, 4, 4**. |
| R19-e | A Small package is required and balances are **10, 5, 2, 1, 2**. | The volunteer submits the distribution. | The app reports that oil requires 2 litres and only 1 litre is available. It refuses the whole package and all five balances remain as saved. |
| R19-f | A Large package is required and balances are **20, 9, 4, 4, 3**. | The volunteer submits the distribution. | The app shows only the rice shortage, requiring 10 kg with 9 kg available, and issues nothing. |
| R20-a | A Small package is required and balances are **10, 5, 2, 2, 2**. | The volunteer submits the distribution. | One distribution is saved, all five balances reach zero, and all rows show **Out of stock**. |
| R20-b | A Small package is required and balances are **19, 10, 4, 3, 2**. | The volunteer completes the distribution and checks stock before and after refresh. | Balances are **9, 5, 2, 1, 0** both times. Flour and oil show **Low stock**, daal shows **Out of stock**, and rice and sugar have blank warnings. |
| R20-c | The last saved slip is `RD-000001`, all validation checks pass for another family, and saving fails. | The volunteer submits the distribution, then retries after saving becomes available. | The first submission shows the save error and leaves saved data intact. The retry records one distribution, deducts one package, and issues `RD-000002`. |
| R20-d | Saved desk data contains existing family registrations and stock balances with no distribution history. | The volunteer opens the desk, completes a valid Small distribution, refreshes, and uses the Families and Stock forms. | Existing records, statuses, and masking remain intact. The distribution remains saved and deducts exactly one Small package. Registration, stock additions, their validation, and the package reference still work. |
| R21-a | Nila Example's eligible four-member family is registered in Lyari and the desk has no prior distribution. | The volunteer completes a distribution. | The slip shows `RD-000001`, the submitted date, Nila Example, Lyari, the masked CNIC, Small, and 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, and 2 kg daal. |
| R21-b | The last saved slip is `RD-000001` and a later submission is refused for insufficient stock. | The next valid distribution is saved. | The slip is `RD-000002`. |
| R21-c | Slip `RD-000001` was saved on December 31, 2026. | The volunteer refreshes, then saves a valid distribution for January 1, 2027. | The new slip is `RD-000002` and the original distribution retains its number and details. |
| R21-d | Two eligible families have not yet collected and stock can supply both. | The volunteer completes both distributions on the same date in a desk with empty history. | The first slip is `RD-000001` and the second is `RD-000002`. |

## 5. Edge cases

- A backdated collection can be a duplicate of a saved record earlier in history, even when the latest record is in another month.
- The start of a new calendar month in Karachi can occur while the browser still shows the previous local date.
- One item short by one unit blocks the whole distribution even when every other item has exactly enough.
- A storage failure after all checks pass preserves balances, collection history, and the next slip number for retry.
- February 29 is accepted in a leap year and refused in a non-leap year.

## 6. Not included

- Supervisor approval workflow, family editing, and family deletion.
- Partial or substitute packages, distribution reversals, and slip printing.
- Monthly reports, CSV downloads, SMS, and WhatsApp.

## 7. Questions and client answers

No client answers are recorded for Feature 3. The following are developer-approved project decisions.

| Topic | Developer decision |
|---|---|
| R18 monthly period | Use the submitted date's calendar year and month in Asia/Karachi. |
| Distribution date | Default to today in Asia/Karachi. Accept valid past and current dates. Refuse future and invalid dates. |
| R21 slip sequence | Start at `RD-000001`, advance by one per successful distribution, and continue across months and browser refreshes. Refusals and failed saves leave the next number available. |
| Validation priority | Show the first applicable error in this order: CNIC input, date, registration, eligibility, duplicate collection, stock. For multiple shortages, use the existing item order. |
| Stock shortage | Refuse the entire distribution if any package item is short. Leave all saved data unchanged. |
| Slip details and CNIC privacy | Include the family area on the slip. Mask CNICs in displayed records, slips, and messages. |
| Compatibility | Preserve existing function signatures, Families and Stock functionality, and saved desk data. |

## 8. Change log

- v1 (2026-12-13) — Proposed Distribution Day specification for review.
- v2 (2026-12-13) — Recorded developer-approved decisions, added family area to the slip, adopted rule-based acceptance criterion IDs, and expanded date, boundary, sequencing, failure, and persistence coverage.
