# Spec: Families

- Feature: 01 Families
- Status: Checked

## 1. Goal

Volunteers register families at the ration desk and see which families are eligible, need a supervisor's review, or are not eligible. The family list lets volunteers find saved registrations and see their eligibility status.

## 2. User stories

- As a volunteer, I want to enter a family's details and see its eligibility result after registration so I can explain the outcome.
- As a volunteer, I want a clear error message when registration is refused so I can correct invalid details or recognize a duplicate.
- As a volunteer, I want to see registered families and their eligibility statuses with their CNICs masked so I can identify prior registrations.
- As a supervisor, I want families that need review to be identified so I know which cases require attention.

## 3. Rules

- **R1.** Each family registration requires the name of the head of the family. The registration form collects that name, CNIC, phone number, area, member count, and total monthly family income.
- **R2.** The CNIC must have five digits, a dash, seven digits, a dash, and one final digit.
- **R3.** The phone number must have exactly 11 digits and start with `03`.
- **R4.** The area must be Naya Nazimabad, Orangi, Korangi, Lyari, or Malir.
- **R5.** The number of family members must be a whole number from **1 through 20**, including both limits.
- **R6.** Total monthly income for the whole family must be a whole number of rupees.
- **R7.** Each CNIC can be registered only once.
- **R8.** Divide monthly family income by the number of family members. A family is **eligible** at Rs 8,000 or less per person, **review** above Rs 8,000 through Rs 12,000 per person, and **not eligible** above Rs 12,000 per person. A family in review must wait for a supervisor's check before receiving ration. Show the result after successful registration and in the family list. All three results are valid registration outcomes.
- **R9.** Never show a full CNIC on screen. When showing a CNIC, including in the family list, display its first five digits, seven asterisks in place of the middle digits, and its final digit, with the two dashes.
- **R10.** If registration is refused, show a clear message explaining the reason and save nothing from the submission. The family count and existing family records, including their details and eligibility statuses, must remain unchanged.

## 4. Acceptance criteria

All examples use made-up details. A submission uses this example unless its criterion specifies a replacement value.

| Field | Example value |
|---|---|
| Head of family | Nila Example |
| CNIC | First group `42101`, middle group `0000123`, final digit `1`, entered with dashes between groups |
| Phone number | `03001234567` |
| Area | Lyari |
| Family members | 2 |
| Monthly family income | Rs 16,000 |

Each criterion starts with no saved registrations unless it specifies otherwise.

| ID | Given | When | Then |
|---|---|---|---|
| R1-a | The volunteer needs to register Nila Example. | The volunteer opens the registration form. | The form provides fields for head-of-family name, CNIC, phone, area, family members, and monthly family income. |
| R1-b | The head-of-family name is Nila Example. | The volunteer submits the example registration. | The family is saved and the family list shows Nila Example. |
| R1-c | The name field is empty. | The volunteer submits the form. | Registration is refused and the message says the head-of-family name is required. |
| R2-a | The example CNIC has groups `42101`, `0000123`, and `1`, separated by dashes. | The volunteer submits the registration. | The CNIC passes validation and the family is saved. |
| R2-b | The CNIC uses `000123` as its middle group. | The volunteer submits the form. | Registration is refused and the message explains that the middle group needs seven digits. |
| R2-c | The example CNIC's groups are entered with no dashes. | The volunteer submits the form. | Registration is refused and the message explains the required format with two dashes. |
| R3-a | The phone number is `03001234567`. | The volunteer submits the form. | The phone number passes validation and the family is saved. |
| R3-b | The phone number is `0300123456`. | The volunteer submits the form. | Registration is refused and the message says the phone number must have 11 digits. |
| R3-c | The phone number is `030012345678`. | The volunteer submits the form. | Registration is refused and the message says the phone number must have 11 digits. |
| R3-d | The phone number is `04001234567`. | The volunteer submits the form. | Registration is refused and the message says the phone number must start with `03`. |
| R4-a | The area is Naya Nazimabad. | The volunteer submits the form. | The family is saved with Naya Nazimabad as its area. |
| R4-b | The area is Orangi. | The volunteer submits the form. | The family is saved with Orangi as its area. |
| R4-c | The area is Korangi. | The volunteer submits the form. | The family is saved with Korangi as its area. |
| R4-d | The area is Lyari. | The volunteer submits the form. | The family is saved with Lyari as its area. |
| R4-e | The area is Malir. | The volunteer submits the form. | The family is saved with Malir as its area. |
| R4-f | The supplied area is Example Colony. | The registration is submitted. | Registration is refused and the message identifies the area as unsupported. |
| R5-a | The member count is **1**. | The volunteer submits the form. | The family is saved with one member. |
| R5-b | The member count is **2**. | The volunteer submits the form. | The family is saved with two members. |
| R5-c | The member count is **19**. | The volunteer submits the form. | The family is saved with 19 members. |
| R5-d | The member count is **20**. | The volunteer submits the form. | The family is saved with 20 members. |
| R5-e | The member count is **0**. | The volunteer submits the form. | Registration is refused and the message states the allowed range of 1 through 20. |
| R5-f | The member count is **21**. | The volunteer submits the form. | Registration is refused and the message states the allowed range of 1 through 20. |
| R5-g | The member count is **2.5**. | The volunteer submits the form. | Registration is refused and the message says the count must be a whole number. |
| R6-a | Monthly family income is Rs 25,000. | The volunteer submits the form. | The family is saved with a monthly income of Rs 25,000. |
| R6-b | Monthly family income is Rs 25,000.50. | The volunteer submits the form. | Registration is refused and the message asks for a whole number of rupees. |
| R6-c | The income field is empty. | The volunteer submits the form. | Registration is refused and the message says monthly family income is required. |
| R6-d | The supplied income value is `unknown`. | The registration is submitted. | Registration is refused and the message asks for a whole number of rupees. |
| R7-a | Nila Example already has the saved example CNIC. | Mira Sample submits the same CNIC with the other example details. | Registration is refused with a duplicate-CNIC message. Nila Example's registration is unchanged. |
| R8-a | Monthly income is Rs 15,999 for two members, or Rs 7,999.50 per person. | The volunteer submits the form. | The family is saved and the result shows **eligible**. |
| R8-b | Monthly income is Rs 16,000 for two members, or **Rs 8,000** per person. | The volunteer submits the form. | The family is saved and the result shows **eligible**. |
| R8-c | Monthly income is Rs 16,001 for two members, or Rs 8,000.50 per person. | The volunteer submits the form. | The family is saved and the result shows **review**. The family needs a supervisor's check before receiving ration. |
| R8-d | Monthly income is Rs 23,999 for two members, or **Rs 11,999.50** per person. | The volunteer submits the form. | The family is saved and the result shows **review**. |
| R8-e | Monthly income is Rs 24,000 for two members, or **Rs 12,000** per person. | The volunteer submits the form. | The family is saved and the result shows **review**. |
| R8-f | Monthly income is Rs 24,001 for two members, or Rs 12,000.50 per person. | The volunteer submits the form. | The family is saved and the result shows **not eligible**. |
| R9-a | Nila Example is registered with the example CNIC and is eligible. | The volunteer opens the family list. | The list shows Nila Example, **eligible**, and `42101-*******-1`. The middle digits are hidden. |
| R9-b | Nila Example already has the saved example CNIC. | Mira Sample submits a duplicate using that CNIC. | The refusal message explains the duplicate without displaying the full CNIC. |
| R10-a | Nila Example's example registration is saved. A new submission for Mira Sample uses middle CNIC group `0000124` and phone number `0300123456`. | The volunteer submits Mira Sample's registration. | The app explains that the phone number must have 11 digits. Nila Example remains the only family in the list, with all details and eligibility unchanged. No part of Mira Sample's submission is saved. |
| R10-b | Nila Example is registered as eligible with the example details. Mira Sample uses the same CNIC and submits Rs 20,000 monthly income for two members. | The volunteer submits Mira Sample's registration. | The app explains that the CNIC is already registered. The list still has one family, Nila Example, with the original details and **eligible** status. No part of Mira Sample's submission is saved. |

## 5. Edge cases

- A submission with zero members is refused before calculating income per person.
- A one-rupee increase in total income for two members can move the family across either eligibility threshold, even when the per-person amount changes by only 50 paisa.
- Submitting a previously registered CNIC with a different name and income leaves the original family details and status intact.

## 6. Not included

- Editing or deleting families.
- The supervisor's workflow for resolving a review case.
- Stock management, ration distribution, and monthly reporting.
- SMS or WhatsApp messages.
- Printing.

## 7. Questions and client answers

Part C was skipped. Client answers are unavailable. The draft criteria compare income per person directly with the thresholds, including fractional rupees, pending clarification.

| Question | Client's answer |
|---|---|
| R1. Should a name containing only spaces count as empty? Are there length or character limits? | Unresolved |
| R2–R4. How should surrounding spaces, alternate number separators, and differences in area capitalization be handled? | Unresolved |
| R6. Is Rs 0 valid? How should negative income be handled, and is there an upper limit? | Unresolved |
| R8. Should the thresholds apply to the exact income per person or to a rounded amount? If rounded, what rule applies? | Unresolved |
| R8. What action can a supervisor take on a family in review? | Unresolved |
| R10. When several fields are invalid, should all reasons be shown together or one at a time? | Unresolved |

## 8. Change log

- v1 (2026-12-12) — First draft saved for manual specification review.
