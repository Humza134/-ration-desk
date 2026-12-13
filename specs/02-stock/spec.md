# Spec: Stock Management

- Feature: 02 Stock Management
- Status: Checked

## 1. Goal

Volunteers can record incoming supplies, check current balances, and see which items need replenishment. The stock screen shows the contents of each ration package, and balances can never fall below zero.

## 2. User stories

- As a volunteer, I want to record an incoming quantity against the correct item so I can keep stock counts accurate.
- As a volunteer, I want to see each item's balance, unit, and warning status so I can identify what needs replenishment.
- As a volunteer, I want to see the quantities in each package and the family sizes they serve so I can check what a family would receive.

## 3. Rules

- **R11.** The stock table shows one row for each of the five supported items, with its balance, unit, and warning status. A fresh stock inventory starts at zero for every item. Saved balances persist through a browser refresh.

  | Item | Unit | Low-stock threshold |
  |---|---|---:|
  | Flour | kg | 10 |
  | Rice | kg | 5 |
  | Sugar | kg | 2 |
  | Oil | litres | 2 |
  | Daal | kg | 2 |

- **R12.** The add-stock form provides an item selector limited to the five items, a quantity field labelled with the selected item's unit, and an **Add stock** action. Trim surrounding whitespace from the quantity field and accept digits, including leading zeros, when they represent a positive whole number. Refuse empty, zero, negative, fractional, scientific-notation, and non-numeric entries. Both the quantity and the resulting balance must be safe integers, with a maximum of 9,007,199,254,740,991. A successful addition increases only the selected item's balance. A refused submission shows a clear error and leaves every balance unchanged.
- **R13.** The stock screen displays both package definitions with their family-size ranges and all five quantities and units. A registered family with 1–4 members maps to Small. A registered family with 5 or more members maps to Large, subject to the existing 20-member registration limit. This mapping does not change eligibility.

  | Package | Family members | Flour (kg) | Rice (kg) | Sugar (kg) | Oil (litres) | Daal (kg) |
  |---|---|---:|---:|---:|---:|---:|
  | Small | 1–4 | 10 | 5 | 2 | 2 | 2 |
  | Large | 5 or more | 20 | 10 | 4 | 4 | 4 |

- **R14.** Show **Out of stock** at zero and **Low stock** at a positive balance strictly below the item's threshold. Show no warning at or above the threshold. Each item has its own warning, updated from its current balance after a successful stock change and after refresh.
- **R15.** A stock reduction may leave a balance at exactly zero. If a requested reduction would make any balance negative, refuse the entire change and leave all balances unchanged. This invariant applies to future stock reductions. Actual ration distribution belongs to Feature 3.
- **Compatibility.** Preserve the existing Ration Desk function names, input types, and return types. `addStock(item: string, quantity: number)` continues to return `Result`, `getStock()` continues to return `Record<Item, number>`, and `getLowStockItems()` continues to return `Item[]`. Text entry rules apply at the form boundary, and the numeric stock operation must enforce the positive safe-integer quantity and safe resulting balance. Preserve the existing distribution signature and all Families functionality, including saved records, registration, validation, duplicate handling, eligibility, family listing, and CNIC masking.

## 4. Acceptance criteria

| ID | Given | When | Then |
|---|---|---|---|
| R11-a | The desk has no saved stock. | The volunteer opens the stock screen. | The table shows exactly five rows, with flour, rice, sugar, and daal each at 0 kg and oil at 0 litres. Each row shows its unit and warning status. |
| R11-b | The volunteer has successfully added 12 kg of flour and 1 litre of oil. | The volunteer refreshes the browser. | The table still shows 12 kg of flour and 1 litre of oil. Rice, sugar, and daal remain at zero. Oil shows **Low stock**, flour has no warning, and the other three rows show **Out of stock**. |
| R12-a | The volunteer opens the add-stock form. | The volunteer selects oil. | The form offers exactly the five supported items, labels the quantity in litres, and provides an **Add stock** action. |
| R12-b | Flour is at 0 kg. | The volunteer adds `1` kg. | Flour becomes 1 kg and all other balances stay the same. |
| R12-c | Rice is at 5 kg. | The volunteer submits `  007  ` as the quantity. | Rice becomes 12 kg and all other balances stay the same. |
| R12-d | Oil is at 3 litres and the volunteer enters an empty value. | The volunteer submits the form. | The app shows a required-quantity error. All balances stay the same. |
| R12-e | Oil is at 3 litres and the volunteer enters a value containing only spaces. | The volunteer submits the form. | The app shows a required-quantity error. All balances stay the same. |
| R12-f | Oil is at 3 litres and the volunteer enters `0`. | The volunteer submits the form. | The app shows an error requiring a quantity above zero. All balances stay the same. |
| R12-g | Oil is at 3 litres and the volunteer enters `-1`. | The volunteer submits the form. | The app shows an error requiring a positive whole number. All balances stay the same. |
| R12-h | Oil is at 3 litres and the volunteer enters `1.5`. | The volunteer submits the form. | The app shows an error requiring a positive whole number. All balances stay the same. |
| R12-i | Oil is at 3 litres and the volunteer enters `1e2`. | The volunteer submits the form. | The app shows an error requiring a positive whole number entered as digits. All balances stay the same. |
| R12-j | Oil is at 3 litres and the volunteer enters `two`. | The volunteer submits the form. | The app shows an error requiring a positive whole number entered as digits. All balances stay the same. |
| R12-k | Oil is at 3 litres and the volunteer enters `1.0`. | The volunteer submits the form. | The app shows an error requiring a positive whole number entered as digits. All balances stay the same. |
| R12-l | Oil is at 3 litres and the volunteer enters `9007199254740992`. | The volunteer submits the form. | The app shows an error explaining that the quantity exceeds the supported integer range. All balances stay the same. |
| R12-m | Daal is at 0 kg. | The volunteer adds `9007199254740991` kg of daal. | Daal becomes exactly 9007199254740991 kg and all other balances stay the same. |
| R12-n | Daal is at 9007199254740991 kg. | The volunteer adds 1 kg of daal. | The addition is refused with a message about the resulting balance exceeding the supported integer range. All balances stay the same. |
| R12-o | A submitted addition specifies salt and a quantity of 2. | The desk processes the addition. | The app explains that the item is unsupported. All balances stay the same and the table still has five rows. |
| R13-a | The volunteer needs the package definitions. | The volunteer opens the stock screen. | The package information shows both family-size ranges and all five quantities and units exactly as listed in section 3. |
| R13-b | Four valid registered families have 1, 4, 5, and 20 members respectively. | Their package sizes are determined. | The 1- and 4-member families map to Small. The 5- and 20-member families map to Large. Eligibility results stay the same. |
| R14-flour-zero | The flour balance is zero. | The volunteer views the stock table. | The flour row shows **Out of stock**. |
| R14-flour-below | The flour balance is 9 kg. | The volunteer views the stock table. | The flour row shows **Low stock**. |
| R14-flour-at | The flour balance is 9 kg and its row shows **Low stock**. | The volunteer adds 1 kg of flour. | The flour balance becomes 10 kg and its warning clears. |
| R14-flour-above | The flour balance is 11 kg. | The volunteer views the stock table. | The flour row shows no warning. |
| R14-rice-zero | The rice balance is zero. | The volunteer views the stock table. | The rice row shows **Out of stock**. |
| R14-rice-below | The rice balance is 4 kg. | The volunteer views the stock table. | The rice row shows **Low stock**. |
| R14-rice-at | The rice balance is 4 kg and its row shows **Low stock**. | The volunteer adds 1 kg of rice. | The rice balance becomes 5 kg and its warning clears. |
| R14-rice-above | The rice balance is 6 kg. | The volunteer views the stock table. | The rice row shows no warning. |
| R14-sugar-zero | The sugar balance is zero. | The volunteer views the stock table. | The sugar row shows **Out of stock**. |
| R14-sugar-below | The sugar balance is 1 kg. | The volunteer views the stock table. | The sugar row shows **Low stock**. |
| R14-sugar-at | The sugar balance is 1 kg and its row shows **Low stock**. | The volunteer adds 1 kg of sugar. | The sugar balance becomes 2 kg and its warning clears. |
| R14-sugar-above | The sugar balance is 3 kg. | The volunteer views the stock table. | The sugar row shows no warning. |
| R14-oil-zero | The oil balance is zero. | The volunteer views the stock table. | The oil row shows **Out of stock**. |
| R14-oil-below | The oil balance is 1 litre. | The volunteer views the stock table. | The oil row shows **Low stock**. |
| R14-oil-at | The oil balance is 1 litre and its row shows **Low stock**. | The volunteer adds 1 litre of oil. | The oil balance becomes 2 litres and its warning clears. |
| R14-oil-above | The oil balance is 3 litres. | The volunteer views the stock table. | The oil row shows no warning. |
| R14-daal-zero | The daal balance is zero. | The volunteer views the stock table. | The daal row shows **Out of stock**. |
| R14-daal-below | The daal balance is 1 kg. | The volunteer views the stock table. | The daal row shows **Low stock**. |
| R14-daal-at | The daal balance is 1 kg and its row shows **Low stock**. | The volunteer adds 1 kg of daal. | The daal balance becomes 2 kg and its warning clears. |
| R14-daal-above | The daal balance is 3 kg. | The volunteer views the stock table. | The daal row shows no warning. |
| R15-a | Flour is at 10 kg. | An otherwise valid stock reduction requests 10 kg of flour. | The reduction succeeds and flour becomes 0 kg. |
| R15-b | Flour is at 10 kg. | A stock reduction requests 11 kg of flour. | The reduction is refused and all balances stay the same. |
| R15-c | Balances are 10 kg flour, 5 kg rice, 2 kg sugar, 1 litre oil, and 2 kg daal. | A stock reduction requests the quantities in one Small package. | The reduction is refused because oil is short by 1 litre. All five balances stay the same. |
| FAM-STOCK-a | The family list contains saved example families with eligible, review, and not-eligible statuses. | The volunteer submits a valid stock addition, submits an invalid stock addition, and refreshes the browser. | The family list still shows the same records and statuses, and displayed CNICs remain masked. Existing registration and validation behavior remains available. |

## 5. Edge cases

- A whitespace-only quantity is treated as empty. An entry consisting of zeros still represents zero and is refused.
- A quantity of 1 is valid by itself, but adding it to a balance already at the safe-integer maximum is refused and leaves the balance intact.
- Multiple item warnings can appear together. Replenishing one item to its threshold clears only that item's warning.
- One item short by one unit blocks the whole multi-item reduction, even when every other item has exactly enough.

## 6. Not included

- Actual ration distribution, distribution eligibility checks, monthly pickup limits, and slip numbers. These belong to Feature 3.
- Changes to Families or the supervisor review workflow.
- Monthly reports, CSV downloads, SMS or WhatsApp messages, and printing.

## 7. Questions and client answers

No client meeting answers are recorded for Feature 2. The following decisions were approved by the developer on 2026-12-13.

| Rule | Developer decision |
|---|---|
| R12 | Accept positive whole numbers entered as digits. Trim surrounding whitespace and accept leading zeros. Reject empty, negative, zero, fractional, scientific-notation, and non-numeric inputs. Refuse unsafe integer quantities and resulting balances. |
| R14 | Use thresholds of 10 kg flour, 5 kg rice, 2 kg sugar, 2 litres oil, and 2 kg daal. Show **Out of stock** at zero, **Low stock** at positive balances below threshold, and no warning at or above threshold. |
| Compatibility and scope | Preserve the existing function contract and all Families functionality. Keep actual ration distribution in Feature 3. |

## 8. Change log

- v1 (2026-12-13) — Proposed Feature 2 specification for review.
- v2 (2026-12-13) — Recorded developer decisions, added warning boundaries for all five items, and specified browser refresh persistence and safe-integer validation.
