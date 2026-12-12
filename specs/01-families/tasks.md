# Tasks: Families

- Plan: specs/01-families/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

Use the criterion-to-file mapping in the plan. In tasks 1–6, use the existing Vitest setup and verify that new cases fail for the missing behavior, then report the result before beginning the next task. Resolve the plan's open decisions before finalizing the affected behavior.

- [ ] 1 (R1–R3, 30 min) — Write R1-a through R1-c, R2-a through R2-c, and R3-a through R3-d. | Files: `tests/01-families.test.ts`, `tests/01-families-ui.test.tsx` | Done when: ten individually named tests exercise form fields, successful registration, and name, CNIC, and phone validation.
- [ ] 2 (R4–R5, 30 min) — Write R4-a through R4-f and R5-a through R5-g, using table-driven cases with individual IDs. | Files: `tests/01-families.test.ts` | Done when: thirteen tests cover every supported area, an unsupported area, both member limits, adjacent values, and a fractional count.
- [ ] 3 (R6–R7, 25 min) — Write R6-a through R6-d and R7-a. | Files: `tests/01-families.test.ts`, `tests/01-families-ui.test.tsx` | Done when: five tests cover whole, fractional, blank, and nonnumeric income and preservation of the original record after a duplicate.
- [ ] 4 (R8, 25 min) — Write R8-a through R8-f. | Files: `tests/01-families-ui.test.tsx` | Done when: six tests verify the saved and displayed result immediately below, at, and above both thresholds, with the draft comparison noted.
- [ ] 5 (R9, 20 min) — Write R9-a and R9-b. | Files: `tests/01-families-ui.test.tsx` | Done when: two tests cover the masked family list and duplicate message.
- [ ] 6 (R10, 20 min) — Write R10-a and R10-b. | Files: `tests/01-families-ui.test.tsx` | Done when: two tests compare the original record, list, and stored snapshot and check that refusals attempt no write.
- [ ] 7 (R7, R10, 25 min) — Set up isolated desk state, snapshot export and rehydration, and CNIC lookup. | Files: `lib/ration-desk.ts`, `lib/family-snapshot.ts` | Done when: snapshots round-trip and independent desks do not share mutable records.
- [ ] 8 (R1–R4, 25 min) — Add name, CNIC, phone, and area validation. | Files: `lib/ration-desk.ts` | Done when: specified invalid inputs produce clear errors before any state change.
- [ ] 9 (R5–R6, 20 min) — Add member count and income validation. | Files: `lib/ration-desk.ts` | Done when: the numeric validation accepts specified whole values and refuses invalid counts and fractional rupees.
- [ ] 10 (R7–R8, R10, 25 min) — Complete registration, duplicate handling, and status calculation. | Files: `lib/ration-desk.ts` | Done when: all three outcomes save one record each on valid input, duplicate and invalid inputs save nothing, and the domain criterion tests pass.
- [ ] 11 (R9, 15 min) — Implement masking and the masked family list projection. | Files: `lib/ration-desk.ts`, `lib/family-snapshot.ts` | Done when: projected rows contain the name, status, and masked identifier with all seven middle digits hidden.
- [ ] 12 (R7–R10, 30 min) — Connect snapshot load, staged submission, and success-only persistence. | Files: `app/families-storage.ts` | Done when: saved families reload and a refusal or failed write does not publish a candidate record.
- [ ] 13 (R1–R6, 30 min) — Build and mount the registration form with raw value handling. | Files: `app/families.tsx`, `app/page.tsx` | Done when: all six fields are available and submission preserves the distinction between blank, nonnumeric, and numeric inputs.
- [ ] 14 (R7–R10, 30 min) — Show results, refusal messages, and the masked list. | Files: `app/families.tsx` | Done when: UI criteria pass and a browser check with fictional data confirms the form, three outcomes, refusal, masked list, and refresh behavior.
- [ ] 15 (R1–R10, 30 min) — Run the full suite and production build. | Files: `package.json`, `lib/ration-desk.ts`, `lib/family-snapshot.ts`, `app/families-storage.ts`, `app/families.tsx`, `app/page.tsx`, `tests/01-families.test.ts`, `tests/01-families-ui.test.tsx` (verification only) | Done when: `npm test` and `npm run build` both pass.
