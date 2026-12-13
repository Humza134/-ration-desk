# Plan: Stock Management

- Spec: specs/02-stock/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Write the criterion tests in Vitest before implementing stock behavior.  
Keep stock rules in the domain layer and retain every existing Ration Desk signature.  
Extend the shared desk snapshot with stock and reuse the browser storage path so existing Families data survives.  
Render the stock form, balances, warnings, and package reference alongside Families. Keep ration distribution and reporting in their respective later features.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Own stock per desk, apply stock operations, and round-trip the shared snapshot. |
| `lib/stock.ts` | New | Hold item units and thresholds, shared package definitions and size selection, and the atomic stock reduction rule. Its helpers are internal to the project. |
| `app/families-storage.ts` | Changed | Share desk snapshot reads and writes under the existing key while preserving the family adapter's signatures and messages. |
| `app/stock-storage.ts` | New | Load stock through the shared adapter and persist only successful additions. |
| `app/stock.tsx` | New | Validate raw quantity text and render the form, feedback, stock table, and package reference. |
| `app/page.tsx` | Changed | Add the Stock section to the existing home page alongside Families. |
| `tests/02-stock.test.ts` | New | Test domain item validation, package selection, and the stock reduction invariant. |
| `tests/02-stock-ui.test.tsx` | New | Test form submission, rendered stock information, refresh persistence, and Families compatibility. |

## 3. Data

Continue using the `ration-desk-data` localStorage key. Extend the serialized desk snapshot with a `stock` record keyed by the five existing item IDs. For example, a desk with no registrations and two restocked items saves `{"families":[],"stock":{"flour":12,"rice":0,"sugar":0,"oil":1,"daal":0}}`.

A legacy snapshot containing only `families` loads those same records with zero stock. Keep quantities as nonnegative safe integers. Each desk owns its balances and returns copies in `getStock()` and `getData()`. Both stock additions and family registrations load the latest snapshot immediately before applying their own mutation and save the complete snapshot on success. Preserve the existing Families projection and error handling. Keep localStorage and React outside the domain layer.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| Existing `createRationDesk(saved?)` and `getData()` | Optional opaque `DeskData` snapshot when constructing the desk | Existing `RationDesk` and `DeskData` types | **R11.** Initialize all five balances, restore saved stock, and preserve Families data. |
| Existing `getStock()` | None | `Record<Item, number>` | **R11, R15.** Return a copy of current balances. |
| Stock form submission handler | Selected item and raw quantity text | Existing `Result` convention | **R12.** Trim, check digits before conversion, and distinguish required, invalid, zero, and unsafe inputs. |
| Existing `addStock(item, quantity)` | `string`, `number` | `Result` | **R12, R15.** Validate the item, positive safe integer, and safe resulting balance before changing stock. |
| Internal package selection in `lib/stock.ts` | Valid registered member count | Small or Large definition with item quantities | **R13.** Apply the existing size split and share the package data with the reference table. |
| Existing `getLowStockItems()` and stock row rendering | No argument to desk method. Current balance for row rendering. | `Item[]` from the desk and warning labels in the UI | **R14.** Centralize threshold comparisons in the domain. Render zero as **Out of stock**, flagged positive balances as **Low stock**, and no warning at or above threshold. |
| Internal stock reduction in `lib/stock.ts` | Current balances and requested item quantities | Result carrying new balances on success or an error on refusal | **R15.** Check every requested item's sufficiency before returning any changed balances. Allow an exact reduction to zero. Test the rule directly without exposing a new Ration Desk method or wiring distribution. |
| Shared browser snapshot adapter | Storage reader or writer and an operation on the loaded desk | Read data or existing result convention for a save | **R11–R12, Families compatibility.** Reload on mount, preserve both parts of the snapshot, and publish new balances only after saving succeeds. |

`registerFamily`, `getFamily`, `maskCnic`, `distribute`, and `getMonthlyReport` retain their existing signatures. Feature 3 owns calls that actually issue ration.

## 5. Screens

The home page retains the Families form and list and adds a Stock section. The add-stock form uses a five-item selector, a quantity field with the selected item's unit, and an **Add stock** action. Keep the raw input available for validation. Show refusals clearly and leave displayed balances unchanged after a refusal.

The stock table shows the five rows with item, balance, unit, and warning. After loading saved data or adding stock successfully, display warnings from the current balances. Below the stock controls, display the Small and Large package ranges and all five quantities with units.

## 6. Test plan

Use the existing Vitest harness and Families precedent for static markup and injected storage. Exercise the real stock submission and read paths with serialized storage. For refresh tests, discard the old desk and view, read a fresh storage interface over the same bytes, and render again. Also check a real browser refresh during final verification. Verify the expected refusal message and unchanged balances in each rejected-input test, including no persistence on refusal. Each row below is one individually named test.

| Test name | Checks criterion | Test file |
|---|---|---|
| R11-a renders the five zero-balance rows with units and warnings | R11-a | tests/02-stock-ui.test.tsx |
| R11-b restores saved balances and warning labels after reload | R11-b | tests/02-stock-ui.test.tsx |
| R12-a renders five item choices and changes the quantity unit to litres | R12-a | tests/02-stock-ui.test.tsx |
| R12-b adds one kilogram of flour without changing other balances | R12-b | tests/02-stock-ui.test.tsx |
| R12-c adds trimmed zero-padded digits to an existing balance | R12-c | tests/02-stock-ui.test.tsx |
| R12-d refuses empty input with a required-quantity error | R12-d | tests/02-stock-ui.test.tsx |
| R12-e refuses whitespace-only input with a required-quantity error | R12-e | tests/02-stock-ui.test.tsx |
| R12-f refuses zero with a positive-quantity error | R12-f | tests/02-stock-ui.test.tsx |
| R12-g refuses negative input with a positive whole-number error | R12-g | tests/02-stock-ui.test.tsx |
| R12-h refuses fractional input with a whole-number error | R12-h | tests/02-stock-ui.test.tsx |
| R12-i refuses scientific notation with a digits-only error | R12-i | tests/02-stock-ui.test.tsx |
| R12-j refuses non-numeric input with a digits-only error | R12-j | tests/02-stock-ui.test.tsx |
| R12-k refuses decimal notation for a whole value | R12-k | tests/02-stock-ui.test.tsx |
| R12-l refuses an unsafe quantity with a range error | R12-l | tests/02-stock-ui.test.tsx |
| R12-m adds the largest safe integer exactly | R12-m | tests/02-stock-ui.test.tsx |
| R12-n refuses a resulting balance above the safe-integer limit | R12-n | tests/02-stock-ui.test.tsx |
| R12-o refuses salt and preserves all five balances | R12-o | tests/02-stock.test.ts |
| R13-a renders both package definitions with ranges quantities and units | R13-a | tests/02-stock-ui.test.tsx |
| R13-b maps registered members 1 and 4 to Small and 5 and 20 to Large without changing eligibility | R13-b | tests/02-stock.test.ts |
| R14-flour-zero shows Out of stock for zero flour | R14-flour-zero | tests/02-stock-ui.test.tsx |
| R14-flour-below shows Low stock for flour one unit below 10 kg | R14-flour-below | tests/02-stock-ui.test.tsx |
| R14-flour-at clears the flour warning after restocking to 10 kg | R14-flour-at | tests/02-stock-ui.test.tsx |
| R14-flour-above shows no warning for flour one unit above 10 kg | R14-flour-above | tests/02-stock-ui.test.tsx |
| R14-rice-zero shows Out of stock for zero rice | R14-rice-zero | tests/02-stock-ui.test.tsx |
| R14-rice-below shows Low stock for rice one unit below 5 kg | R14-rice-below | tests/02-stock-ui.test.tsx |
| R14-rice-at clears the rice warning after restocking to 5 kg | R14-rice-at | tests/02-stock-ui.test.tsx |
| R14-rice-above shows no warning for rice one unit above 5 kg | R14-rice-above | tests/02-stock-ui.test.tsx |
| R14-sugar-zero shows Out of stock for zero sugar | R14-sugar-zero | tests/02-stock-ui.test.tsx |
| R14-sugar-below shows Low stock for sugar one unit below 2 kg | R14-sugar-below | tests/02-stock-ui.test.tsx |
| R14-sugar-at clears the sugar warning after restocking to 2 kg | R14-sugar-at | tests/02-stock-ui.test.tsx |
| R14-sugar-above shows no warning for sugar one unit above 2 kg | R14-sugar-above | tests/02-stock-ui.test.tsx |
| R14-oil-zero shows Out of stock for zero oil | R14-oil-zero | tests/02-stock-ui.test.tsx |
| R14-oil-below shows Low stock for oil one unit below 2 litres | R14-oil-below | tests/02-stock-ui.test.tsx |
| R14-oil-at clears the oil warning after restocking to 2 litres | R14-oil-at | tests/02-stock-ui.test.tsx |
| R14-oil-above shows no warning for oil one unit above 2 litres | R14-oil-above | tests/02-stock-ui.test.tsx |
| R14-daal-zero shows Out of stock for zero daal | R14-daal-zero | tests/02-stock-ui.test.tsx |
| R14-daal-below shows Low stock for daal one unit below 2 kg | R14-daal-below | tests/02-stock-ui.test.tsx |
| R14-daal-at clears the daal warning after restocking to 2 kg | R14-daal-at | tests/02-stock-ui.test.tsx |
| R14-daal-above shows no warning for daal one unit above 2 kg | R14-daal-above | tests/02-stock-ui.test.tsx |
| R15-a permits a stock reduction that reaches zero | R15-a | tests/02-stock.test.ts |
| R15-b refuses a reduction below zero and preserves all balances | R15-b | tests/02-stock.test.ts |
| R15-c refuses the entire Small package reduction when oil is short | R15-c | tests/02-stock.test.ts |
| FAM-STOCK-a preserves legacy family data statuses masking and registration through stock submissions and reload | FAM-STOCK-a | tests/02-stock-ui.test.tsx |

## 7. Risks

- **Spec review is pending.** The committed spec at `9f38baa` and the working copy both say **Draft**. Start test writing after the spec is marked **Checked** and that status is committed.
- **Saved family or stock data could be overwritten.** Use the same storage key and load the latest full snapshot for both write paths. Verify a legacy Families snapshot, stock writes followed by refresh, and a subsequent family registration that retains stock.
- **Numeric coercion could accept forbidden text or round a balance.** Validate the raw digits before conversion and independently validate integer safety in the domain operation.
- **A stock reduction could partially change balances.** Check all requested items before producing a new balance record and keep this operation outside the Feature 3 workflow.
- **Warning thresholds could drift from displayed balances.** Use the domain thresholds and verify zero, below, at, and above for each item.
