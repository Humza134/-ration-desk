/// <reference types="vite/client" />

import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadFamilyRows, loadSnapshot, type StorageWriter } from "@/app/families-storage";
import { submitFamilyForm } from "@/app/families";
import { loadStockView } from "@/app/stock-storage";
import { PackageReference, StockTable, submitStockForm } from "@/app/stock";
import { createRationDesk, ITEMS, type Family, type Item, type Result } from "@/lib/ration-desk";

type Stock = Record<Item, number>;
type Slip = {
  slip: string;
  date: string;
  name: string;
  area: string;
  cnic: string;
  packageName: string;
  quantities: Stock;
};
type DistributionScreen = {
  DistributionForm: ComponentType;
  DistributionSlip: ComponentType<{ slip: Slip }>;
  submitDistributionForm(storage: StorageWriter, values: { cnic: string; date: string }): Result<{ slip: Slip }>;
};

const screens = import.meta.glob<DistributionScreen>("../app/distribution.tsx", { eager: true });
const storageKey = "ration-desk-data";
const today = "2026-12-13";
const family: Family = {
  name: "Nila Example", cnic: "42101-0000123-1", phone: "03001234567",
  area: "Lyari", members: 4, income: 16000, status: "eligible",
};
const other: Family = { ...family, name: "Mira Sample", cnic: "42101-0000124-2" };
const small = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const double = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
const zero = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T10:00:00Z"));
});

afterEach(() => vi.useRealTimers());

function screen() {
  const view = screens["../app/distribution.tsx"];
  expect(view, "Distribution Day screen and submission are not implemented").toBeDefined();
  return view!;
}

function browserStorage(data: unknown) {
  let saved = JSON.stringify(data);
  let failWrites = false;
  const connect = () => ({
    getItem: (key: string) => key === storageKey ? saved : null,
    setItem: vi.fn((key: string, value: string) => {
      expect(key).toBe(storageKey);
      if (failWrites) throw new Error("Write unavailable");
      saved = value;
    }),
  });
  return {
    ...connect(),
    refresh: connect,
    failWrites(shouldFail: boolean) { failWrites = shouldFail; },
  };
}

function submit(storage: StorageWriter, cnic = family.cnic, date = today): Slip {
  const result = screen().submitDistributionForm(storage, { cnic, date });
  expect(result).toMatchObject({ ok: true });
  if (!result.ok) throw new Error(result.error);
  return result.slip;
}

function slipMarkup(slip: Slip) {
  return renderToStaticMarkup(createElement(screen().DistributionSlip, { slip }));
}

function stockMarkup(storage: Pick<Storage, "getItem">) {
  return renderToStaticMarkup(createElement(StockTable, loadStockView(storage)));
}

function expectWarnings(storage: Pick<Storage, "getItem">, expected: Record<Item, string>) {
  const rows = [...stockMarkup(storage).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  for (const item of ITEMS) {
    const row = rows.find((entry) => entry[1].toLowerCase().includes(`>${item}</th>`));
    expect(row, `Expected a stock row for ${item}`).toBeDefined();
    const cells = [...row![1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
    expect(cells.at(-1)?.[1].trim()).toBe(expected[item]);
  }
}

it("R18-f defaults the form to the Karachi date across local midnight", () => {
  const instant = new Date("2026-12-31T19:15:00Z");
  vi.setSystemTime(instant);
  expect(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles" }).format(instant)).toBe("12/31/2026");

  const markup = renderToStaticMarkup(createElement(screen().DistributionForm));
  expect(markup).toMatch(/CNIC/i);
  expect(markup).toMatch(/Distribute ration/i);
  expect(markup).toMatch(/<input\b(?=[^>]*type="date")(?=[^>]*value="2027-01-01")[^>]*>/i);
});

it("R18-g accepts a past leap day and shows that date on the slip", () => {
  vi.setSystemTime(new Date("2028-03-01T10:00:00Z"));
  const storage = browserStorage({ families: [family], stock: double });
  const slip = submit(storage, family.cnic, "2028-02-29");
  expect(slip.date).toBe("2028-02-29");
  expect(slipMarkup(slip)).toMatch(/2028-02-29|(?:29\s+February|February\s+29),?\s+2028/i);
});


it("R20-a deducts exact stock and shows all items out of stock", () => {
  const storage = browserStorage({ families: [family], stock: small });
  expect(submit(storage).slip).toBe("RD-000001");
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect(loadStockView(storage).balances).toEqual(zero);
  expectWarnings(storage, {
    flour: "Out of stock", rice: "Out of stock", sugar: "Out of stock", oil: "Out of stock", daal: "Out of stock",
  });
});

it("R20-b updates balances and warnings immediately and after refresh", () => {
  const storage = browserStorage({
    families: [family],
    stock: { flour: 19, rice: 10, sugar: 4, oil: 3, daal: 2 },
  });
  submit(storage);
  for (const view of [storage, storage.refresh()]) {
    expect(loadStockView(view).balances).toEqual({ flour: 9, rice: 5, sugar: 2, oil: 1, daal: 0 });
    expectWarnings(view, { flour: "Low stock", rice: "", sugar: "", oil: "Low stock", daal: "Out of stock" });
  }
});


it("R20-c preserves saved data and the next slip number on failed save and retry", () => {
  const storage = browserStorage({ families: [family, other], stock: double });
  expect(submit(storage).slip).toBe("RD-000001");
  const prior = storage.getItem(storageKey);
  const priorWarnings = stockMarkup(storage);

  storage.failWrites(true);
  const outcome = screen().submitDistributionForm(storage, { cnic: other.cnic, date: today });
  expect(outcome).toEqual({
    ok: false, error: "Distribution could not be saved. No ration was recorded and stock was unchanged.",
  });
  expect(storage.getItem(storageKey)).toBe(prior);
  expect(stockMarkup(storage)).toBe(priorWarnings);
  expect(loadStockView(storage).balances).toEqual(small);

  storage.failWrites(false);
  const restored = storage.refresh();
  expect(submit(restored, other.cnic).slip).toBe("RD-000002");
  expect(restored.setItem).toHaveBeenCalledTimes(1);
  expect(loadStockView(restored).balances).toEqual(zero);
  expect(loadSnapshot(restored)).toMatchObject({ distributions: [{ slip: "RD-000001" }, { slip: "RD-000002" }] });
});

it("R20-d preserves legacy data and existing Families and Stock workflows", () => {
  const review: Family = { ...other, income: 40000, status: "review" };
  const storage = browserStorage({ families: [family, review], stock: double });
  const originalRows = loadFamilyRows(storage);
  submit(storage);
  const restored = storage.refresh();

  expect(loadFamilyRows(restored)).toEqual(originalRows);
  expect(originalRows).toEqual([
    { name: family.name, cnic: "42101-*******-1", status: "eligible" },
    { name: review.name, cnic: "42101-*******-2", status: "review" },
  ]);
  expect(loadStockView(restored).balances).toEqual(small);
  const prior = restored.getItem(storageKey);
  const input = {
    ...family, name: "Sara Sample", cnic: "42101-0000126-4", members: "4", income: "16000",
  };
  expect(submitFamilyForm(restored, { ...input, name: "" }).ok).toBe(false);
  expect(submitStockForm(restored, { item: "flour", quantity: "0" }).ok).toBe(false);
  expect(restored.getItem(storageKey)).toBe(prior);
  expect(submitFamilyForm(restored, input)).toMatchObject({ ok: true, status: "eligible" });
  expect(submitStockForm(restored, { item: "flour", quantity: "1" })).toEqual({ ok: true });
  const afterWrites = storage.refresh();
  expect(loadFamilyRows(afterWrites)).toHaveLength(3);
  expect(loadStockView(afterWrites).balances).toEqual({ ...small, flour: 11 });
  expect(createRationDesk(loadSnapshot(afterWrites)).distribute(family.cnic, today))
    .toEqual({ ok: false, error: "This family has already collected ration for that month." });
  const packages = renderToStaticMarkup(createElement(PackageReference));
  expect(packages).toContain("Small");
  expect(packages).toContain("Large");
});


it("R21-a renders the first slip with family area and a masked CNIC", () => {
  const storage = browserStorage({ families: [family], stock: double });
  const slip = submit(storage);
  const markup = slipMarkup(slip);
  expect(slip).toMatchObject({
    slip: "RD-000001", date: today, name: family.name, area: "Lyari",
    cnic: "42101-*******-1", packageName: "Small", quantities: small,
  });
  for (const value of ["RD-000001", "Nila Example", "Lyari", "42101-*******-1", "Small"]) {
    expect(markup).toContain(value);
  }
  expect(markup).toMatch(/2026-12-13|(?:13\s+December|December\s+13),?\s+2026/i);
  expect(markup).not.toContain(family.cnic);
  const words = markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
  const units = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };
  for (const item of ITEMS) {
    const quantity = `${small[item]} ${units[item]}`;
    expect(words).toMatch(new RegExp(`(?:${item} ${quantity}|${quantity} ${item})`, "i"));
  }
});

