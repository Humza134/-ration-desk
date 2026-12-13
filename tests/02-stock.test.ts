import "./02-stock-ui.test";

import { expect, it } from "vitest";
import { createRationDesk, type FamilyInput, type Item, type Result } from "@/lib/ration-desk";

type Stock = Record<Item, number>;
const zeroStock: Stock = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

it("R12-o refuses salt and preserves all five balances", () => {
  const balances = { ...zeroStock, oil: 1, rice: 5 };
  const desk = createRationDesk({ families: [], stock: balances });
  expect(desk.addStock("salt", 2)).toEqual({
    ok: false,
    error: expect.stringMatching(/item|salt/i),
  });
  expect(desk.getStock()).toEqual(balances);
  expect(Object.keys(desk.getStock()).sort()).toEqual(Object.keys(zeroStock).sort());
});

type StockRules = {
  packageForMembers(members: number): { name: "Small" | "Large"; quantities: Stock };
  reduceStock(balances: Stock, requested: Partial<Stock>): Result<{ stock: Stock }>;
};

const stockModules = import.meta.glob<StockRules>("../lib/stock.ts", { eager: true });

function stockRules() {
  const rules = stockModules["../lib/stock.ts"];
  expect(rules, "Stock package selection and atomic reduction are not implemented").toBeDefined();
  return rules;
}

it("R13-b maps registered members 1 and 4 to Small and 5 and 20 to Large without changing eligibility", () => {
  const desk = createRationDesk();
  const examples = [
    { members: 1, income: 8_000, status: "eligible", name: "Small" },
    { members: 4, income: 40_000, status: "review", name: "Small" },
    { members: 5, income: 65_000, status: "not_eligible", name: "Large" },
    { members: 20, income: 160_000, status: "eligible", name: "Large" },
  ] as const;
  const inputs = examples.map(({ members, income }, index): FamilyInput => ({
    name: `Stock Example ${index + 1}`,
    cnic: ["42101", String(index + 20).padStart(7, "0"), "1"].join("-"),
    phone: "03001234567",
    area: "Lyari",
    members,
    income,
  }));
  for (const [index, input] of inputs.entries()) {
    expect(desk.registerFamily(input)).toEqual({ ok: true, status: examples[index].status });
  }

  const { packageForMembers } = stockRules();
  for (const [index, input] of inputs.entries()) {
    const registered = desk.getFamily(input.cnic);
    expect(registered).toBeDefined();
    if (!registered) throw new Error("Expected saved family");
    expect(packageForMembers(registered.members).name).toBe(examples[index].name);
    expect(desk.getFamily(input.cnic)?.status).toBe(examples[index].status);
  }
});

it("R15-a permits a stock reduction that reaches zero", () => {
  const { reduceStock } = stockRules();
  const balances = { ...zeroStock, flour: 10, rice: 5 };
  expect(reduceStock(balances, { flour: 10 })).toEqual({
    ok: true,
    stock: { ...zeroStock, rice: 5 },
  });
});

it("R15-b refuses a reduction below zero and preserves all balances", () => {
  const { reduceStock } = stockRules();
  const original = { ...zeroStock, flour: 10, rice: 5 };
  const balances = { ...original };
  expect(reduceStock(balances, { flour: 11 })).toMatchObject({ ok: false });
  expect(balances).toEqual(original);
});

it("R15-c refuses the entire Small package reduction when oil is short", () => {
  const { packageForMembers, reduceStock } = stockRules();
  const original = { flour: 10, rice: 5, sugar: 2, oil: 1, daal: 2 };
  const balances = { ...original };
  expect(reduceStock(balances, packageForMembers(1).quantities)).toMatchObject({ ok: false });
  expect(balances).toEqual(original);
});
