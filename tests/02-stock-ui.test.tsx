/// <reference types="vite/client" />

import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import Home from "@/app/page";
import { loadFamilyRows, submitFamily } from "@/app/families-storage";
import { FamilyList, submitFamilyForm } from "@/app/families";
import type { Family, Item, Result } from "@/lib/ration-desk";

type Stock = Record<Item, number>;
type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "getItem" | "setItem">;
type StockView = { balances: Stock; lowStockItems: Item[] };
type StockScreen = {
  StockForm: ComponentType<{ item: Item }>;
  StockTable: ComponentType<StockView>;
  PackageReference: ComponentType;
  submitStockForm(storage: StorageWriter, values: { item: string; quantity: string }): Result;
};
type StockStorage = { loadStockView(storage: StorageReader): StockView };
const screens = import.meta.glob<StockScreen>("../app/stock.tsx", { eager: true });
const adapters = import.meta.glob<StockStorage>("../app/stock-storage.ts", { eager: true });

const storageKey = "ration-desk-data";
const initial: Stock = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
const items = ["flour", "rice", "sugar", "oil", "daal"] as const;
const itemLabels = { flour: "Flour", rice: "Rice", sugar: "Sugar", oil: "Oil", daal: "Daal" };
const units = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };

function screen() {
  const view = screens["../app/stock.tsx"];
  expect(view, "Stock screen and form submission are not implemented").toBeDefined();
  return view;
}

function readStock(storage: StorageReader) {
  const adapter = adapters["../app/stock-storage.ts"];
  expect(adapter, "Stock storage and reload are not implemented").toBeDefined();
  return adapter.loadStockView(storage);
}

function browserStorage(seed?: { families: Family[]; stock?: Stock }) {
  const data = new Map<string, string>();
  if (seed) data.set(storageKey, JSON.stringify(seed));

  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    refresh() {
      const restored = new Map(data);
      return { getItem: (key: string) => restored.get(key) ?? null };
    },
  };
}

function stockAt(balances: Partial<Stock>) {
  return browserStorage({ families: [], stock: { ...initial, ...balances } });
}

function table(storage: StorageReader) {
  return renderToStaticMarkup(createElement(screen().StockTable, readStock(storage)));
}

function cells(markup: string) {
  return [...markup.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
    .map((match) => match[1].replace(/<[^>]*>/g, "").trim());
}

function itemRow(markup: string, label: string) {
  const rows = [...markup.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  const row = rows.map((match) => cells(match[1]))
    .find((values) => values[0]?.toLowerCase() === label.toLowerCase());
  expect(row, `Expected a row for ${label}`).toBeDefined();
  return row ?? [];
}

function expectStockRow(markup: string, item: Item, balance: number, status: string) {
  const row = itemRow(markup, itemLabels[item]);
  expect(row.slice(1).join(" ")).toMatch(new RegExp(`\\b${balance}\\s+${units[item]}\\b`, "i"));
  if (status) expect(row).toContain(status);
  else expect(row.join(" ")).not.toMatch(/low stock|out of stock/i);
}

function submit(storage: StorageWriter, item: Item, quantity: string) {
  return screen().submitStockForm(storage, { item, quantity });
}

it("R11-a renders the five zero-balance rows with units and warnings", () => {
  const home = renderToStaticMarkup(createElement(Home));
  expect(home).toMatch(/<h[2-6][^>]*>[^<]*stock/i);
  const storage = browserStorage();
  expect(readStock(storage).balances).toEqual(initial);
  const markup = table(storage);
  const body = markup.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? "";
  expect(body.match(/<tr\b/gi)).toHaveLength(5);
  for (const item of items) expectStockRow(markup, item, 0, "Out of stock");
});

it("R11-b restores saved balances and warning labels after reload", () => {
  const storage = browserStorage();
  expect(submit(storage, "flour", "12")).toEqual({ ok: true });
  expect(submit(storage, "oil", "1")).toEqual({ ok: true });
  const refreshed = storage.refresh();
  expect(readStock(refreshed).balances).toEqual({ ...initial, flour: 12, oil: 1 });
  const markup = table(refreshed);
  expectStockRow(markup, "flour", 12, "");
  expectStockRow(markup, "oil", 1, "Low stock");
  for (const item of ["rice", "sugar", "daal"] as const) {
    expectStockRow(markup, item, 0, "Out of stock");
  }
});

it("R12-a renders five item choices and changes the quantity unit to litres", () => {
  const { StockForm } = screen();
  const oilForm = renderToStaticMarkup(createElement(StockForm, { item: "oil" }));
  const flourForm = renderToStaticMarkup(createElement(StockForm, { item: "flour" }));
  const choices = [...oilForm.matchAll(/<option\b[^>]*value="([^"]+)"/gi)].map((match) => match[1]);
  expect(choices.sort()).toEqual([...items].sort());
  expect(oilForm).toMatch(/quantity[^<]*litres/i);
  expect(flourForm).toMatch(/quantity[^<]*kg/i);
  expect(oilForm).toMatch(/<button\b[^>]*>Add stock<\/button>/i);
});

it("R12-b adds one kilogram of flour without changing other balances", () => {
  const storage = stockAt({ rice: 8 });
  expect(submit(storage, "flour", "1")).toEqual({ ok: true });
  expect(readStock(storage).balances).toEqual({ ...initial, rice: 8, flour: 1 });
});

it("R12-c adds trimmed zero-padded digits to an existing balance", () => {
  const storage = stockAt({ rice: 5, oil: 3 });
  expect(submit(storage, "rice", "  007  ")).toEqual({ ok: true });
  expect(readStock(storage).balances).toEqual({ ...initial, rice: 12, oil: 3 });
});

it("R13-a renders both package definitions with ranges quantities and units", () => {
  const { PackageReference } = screen();
  const markup = renderToStaticMarkup(createElement(PackageReference));
  const small = itemRow(markup, "Small");
  const large = itemRow(markup, "Large");
  expect(small[1]).toMatch(/1\s*(?:–|-|to)\s*4/i);
  expect(large[1]).toMatch(/5\s*(?:\+|or more|and above|or above)/i);
  expect(small.slice(2).map((value) => Number.parseInt(value, 10))).toEqual([10, 5, 2, 2, 2]);
  expect(large.slice(2).map((value) => Number.parseInt(value, 10))).toEqual([20, 10, 4, 4, 4]);
  const headers = markup.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i)?.[1] ?? "";
  for (const [index, item] of items.entries()) {
    expect(cells(headers)[index + 2]).toMatch(new RegExp(`^${item}.*\\b${units[item]}\\b`, "i"));
  }
});

function expectRefusedQuantity(quantity: string, message: RegExp, item: Item = "oil", balances: Stock = { ...initial, oil: 3, rice: 5 }) {
  const storage = stockAt(balances);
  const before = storage.getItem(storageKey);
  expect(submit(storage, item, quantity)).toEqual({
    ok: false,
    error: expect.stringMatching(message),
  });
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(storage.refresh().getItem(storageKey)).toBe(before);
  expect(readStock(storage).balances).toEqual(balances);
}

it.each([
  ["R12-d refuses empty input with a required-quantity error", "", /(?=.*quantity)(?=.*required)/i],
  ["R12-e refuses whitespace-only input with a required-quantity error", "   ", /(?=.*quantity)(?=.*required)/i],
  ["R12-f refuses zero with a positive-quantity error", "0", /positive|(?:above|greater than|more than) (?:0|zero)/i],
  ["R12-g refuses negative input with a positive whole-number error", "-1", /(?=.*whole number)(?=.*(?:positive|above|greater))/i],
  ["R12-h refuses fractional input with a whole-number error", "1.5", /whole number/i],
  ["R12-i refuses scientific notation with a digits-only error", "1e2", /(?=.*whole number)(?=.*digits)/i],
  ["R12-j refuses non-numeric input with a digits-only error", "two", /(?=.*whole number)(?=.*digits)/i],
  ["R12-k refuses decimal notation for a whole value", "1.0", /(?=.*whole number)(?=.*digits)/i],
])("%s", (_name, quantity, message) => {
  expectRefusedQuantity(quantity, message);
});

it("R12-l refuses an unsafe quantity with a range error", () => {
  expectRefusedQuantity("9007199254740992", /(?=.*quantity)(?=.*(?:range|limit|large|maximum|safe integer))/i);
});

it("R12-m adds the largest safe integer exactly", () => {
  const storage = stockAt({ rice: 2 });
  expect(submit(storage, "daal", "9007199254740991")).toEqual({ ok: true });
  expect(readStock(storage).balances).toEqual({ ...initial, rice: 2, daal: Number.MAX_SAFE_INTEGER });
});

it("R12-n refuses a resulting balance above the safe-integer limit", () => {
  expectRefusedQuantity("1", /(?=.*balance)(?=.*(?:range|limit|large|maximum|safe integer))/i,
    "daal", { ...initial, daal: Number.MAX_SAFE_INTEGER, oil: 2 });
});

type WarningCase = [name: string, item: Item, balance: number, warning: string, restock: boolean];

function stockWarningCases(cases: WarningCase[]) {
  it.each(cases)("%s", (_name, item, balance, warning, restock) => {
    const storage = stockAt({ [item]: restock ? balance - 1 : balance });
    if (restock) {
      expectStockRow(table(storage), item, balance - 1, "Low stock");
      expect(submit(storage, item, "1")).toEqual({ ok: true });
    }
    expectStockRow(table(storage), item, balance, warning);
  });
}

stockWarningCases([
  ["R14-flour-zero shows Out of stock for zero flour", "flour", 0, "Out of stock", false],
  ["R14-flour-below shows Low stock for flour one unit below 10 kg", "flour", 9, "Low stock", false],
  ["R14-flour-at clears the flour warning after restocking to 10 kg", "flour", 10, "", true],
  ["R14-flour-above shows no warning for flour one unit above 10 kg", "flour", 11, "", false],
  ["R14-rice-zero shows Out of stock for zero rice", "rice", 0, "Out of stock", false],
  ["R14-rice-below shows Low stock for rice one unit below 5 kg", "rice", 4, "Low stock", false],
  ["R14-rice-at clears the rice warning after restocking to 5 kg", "rice", 5, "", true],
  ["R14-rice-above shows no warning for rice one unit above 5 kg", "rice", 6, "", false],
]);

stockWarningCases([
  ["R14-sugar-zero shows Out of stock for zero sugar", "sugar", 0, "Out of stock", false],
  ["R14-sugar-below shows Low stock for sugar one unit below 2 kg", "sugar", 1, "Low stock", false],
  ["R14-sugar-at clears the sugar warning after restocking to 2 kg", "sugar", 2, "", true],
  ["R14-sugar-above shows no warning for sugar one unit above 2 kg", "sugar", 3, "", false],
  ["R14-oil-zero shows Out of stock for zero oil", "oil", 0, "Out of stock", false],
  ["R14-oil-below shows Low stock for oil one unit below 2 litres", "oil", 1, "Low stock", false],
  ["R14-oil-at clears the oil warning after restocking to 2 litres", "oil", 2, "", true],
  ["R14-oil-above shows no warning for oil one unit above 2 litres", "oil", 3, "", false],
  ["R14-daal-zero shows Out of stock for zero daal", "daal", 0, "Out of stock", false],
  ["R14-daal-below shows Low stock for daal one unit below 2 kg", "daal", 1, "Low stock", false],
  ["R14-daal-at clears the daal warning after restocking to 2 kg", "daal", 2, "", true],
  ["R14-daal-above shows no warning for daal one unit above 2 kg", "daal", 3, "", false],
]);

it("FAM-STOCK-a preserves legacy family data statuses masking and registration through stock submissions and reload", () => {
  const families: Family[] = [
    { name: "Nila Example", cnic: ["42101", "0000123", "1"].join("-"), phone: "03001234567", area: "Lyari", members: 2, income: 16_000, status: "eligible" },
    { name: "Mira Sample", cnic: ["42101", "0000124", "2"].join("-"), phone: "03001234568", area: "Malir", members: 3, income: 30_000, status: "review" },
    { name: "Sana Example", cnic: ["42101", "0000125", "3"].join("-"), phone: "03001234569", area: "Orangi", members: 4, income: 52_000, status: "not_eligible" },
  ];
  const storage = browserStorage({ families });
  const expectedRows = [
    { name: "Nila Example", cnic: "42101-*******-1", status: "eligible" },
    { name: "Mira Sample", cnic: "42101-*******-2", status: "review" },
    { name: "Sana Example", cnic: "42101-*******-3", status: "not_eligible" },
  ];
  expect(loadFamilyRows(storage)).toEqual(expectedRows);
  expect(submit(storage, "flour", "12")).toEqual({ ok: true });
  expect(submit(storage, "oil", "0")).toMatchObject({ ok: false });
  const refreshed = storage.refresh();
  expect(loadFamilyRows(refreshed)).toEqual(expectedRows);
  expect(JSON.parse(refreshed.getItem(storageKey) ?? "null").families).toEqual(families);
  const markup = renderToStaticMarkup(createElement(FamilyList, { families: loadFamilyRows(refreshed) }));
  for (const row of expectedRows) {
    expect(markup).toContain(row.name);
    expect(markup).toContain(row.cnic);
  }
  for (const family of families) expect(markup).not.toContain(family.cnic);
  expect(markup).toMatch(/>Eligible</);
  expect(markup).toMatch(/>Review</);
  expect(markup).toMatch(/>Not eligible</);

  const nextFamily = {
    name: "Amina Sample",
    cnic: ["42101", "0000126", "4"].join("-"),
    phone: "03001234560",
    area: "Korangi",
    members: 2,
    income: 8_000,
  };
  expect(submitFamilyForm(storage, { ...nextFamily, name: "", members: "2", income: "8000" }))
    .toMatchObject({ ok: false, error: expect.stringMatching(/name.*required/i) });
  expect(loadFamilyRows(storage)).toEqual(expectedRows);
  expect(submitFamily(storage, nextFamily)).toEqual({ ok: true, status: "eligible" });
  expect(loadFamilyRows(storage)).toHaveLength(4);
  expect(readStock(storage.refresh()).balances).toEqual({ ...initial, flour: 12 });
});
