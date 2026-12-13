/// <reference types="vite/client" />

import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { createRationDesk, maskCnic, type FamilyInput } from "@/lib/ration-desk";
import { familyListRows } from "@/lib/family-snapshot";
import { loadFamilyRows, submitFamily } from "@/app/families-storage";
import "./01-families-ui.test";

const example: FamilyInput = {
  name: "Nila Example",
  cnic: ["42101", "0000123", "1"].join("-"),
  phone: "03001234567",
  area: "Lyari",
  members: 2,
  income: 16_000,
};

function expectSaved(overrides: Partial<FamilyInput> = {}) {
  const desk = createRationDesk();
  const input = { ...example, ...overrides };

  expect(desk.registerFamily(input)).toMatchObject({ ok: true });
  expect(desk.getFamily(input.cnic)).toMatchObject(input);
}

function expectRefusal(overrides: Partial<FamilyInput>, reason: RegExp) {
  const desk = createRationDesk();
  const input = { ...example, ...overrides };
  const before = structuredClone(desk.getData());

  expect(desk.registerFamily(input)).toMatchObject({
    ok: false,
    error: expect.stringMatching(reason),
  });
  expect(desk.getFamily(input.cnic)).toBeUndefined();
  expect(desk.getData()).toEqual(before);
}

describe("Families registration", () => {
  it("R1-a exposes all six registration fields", () => {
    const markup = renderToStaticMarkup(createElement(Home));

    expect(markup).toMatch(/<form\b/i);
    for (const label of [
      /head[- ]of[- ](?:the[- ])?family|family head/i,
      /CNIC/i,
      /phone/i,
      /area/i,
      /members/i,
      /monthly.*income/i,
    ]) {
      expect(markup).toMatch(label);
    }
  });

  it("R1-b shows Nila Example in the family list after storage reload", () => {
    const desk = createRationDesk();

    expect(desk.registerFamily(example)).toMatchObject({ ok: true });

    const reloaded = createRationDesk(desk.getData());
    expect(reloaded.getFamily(example.cnic)).toMatchObject({ name: "Nila Example" });

    // Use the planned adapter and list view without mocking their behavior.
    // Optional imports let Vitest collect the tests before those modules exist.
    type FamilyRow = { name: string; cnic: string; status: string };
    type FamiliesStorage = {
      submitFamily(storage: Pick<Storage, "getItem" | "setItem">, input: FamilyInput):
        ReturnType<typeof desk.registerFamily>;
      loadFamilyRows(storage: Pick<Storage, "getItem">): FamilyRow[];
    };
    type FamiliesView = {
      FamilyList: ComponentType<{ families: FamilyRow[] }>;
    };
    const adapters = import.meta.glob<FamiliesStorage>("../app/families-storage.ts", { eager: true });
    const views = import.meta.glob<FamiliesView>("../app/families.tsx", { eager: true });
    const adapter = adapters["../app/families-storage.ts"];
    const view = views["../app/families.tsx"];

    expect(adapter, "Families storage adapter is not implemented").toBeDefined();
    expect(view?.FamilyList, "Families list view is not implemented").toBeTypeOf("function");

    const stored = new Map<string, string>();
    const browserStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => { stored.set(key, value); },
    };
    expect(adapter.loadFamilyRows(browserStorage)).toEqual([]);
    expect(adapter.submitFamily(browserStorage, example)).toMatchObject({ ok: true });
    expect(stored.size).toBeGreaterThan(0);

    // Give the reload a fresh read interface over only the serialized storage.
    const saved = new Map(stored);
    const families = adapter.loadFamilyRows({
      getItem: (key: string) => saved.get(key) ?? null,
    });
    const markup = renderToStaticMarkup(createElement(view.FamilyList, { families }));
    expect(markup).toContain("Nila Example");
  });
  it("R1-c refuses an empty head-of-family name", () => {
    expectRefusal({ name: "" }, /(?=.*name)(?=.*(?:required|missing|enter))/i);
  });

  it("R2-a accepts the dashed CNIC", () => {
    expectSaved();
  });

  it("R2-b refuses a CNIC with a six-digit middle group", () => {
    expectRefusal(
      { cnic: ["42101", "000123", "1"].join("-") },
      /(?=.*cnic)(?=.*(?:middle.*(?:7|seven)|5\D+7\D+1))/i,
    );
  });

  it("R2-c refuses a CNIC without dashes", () => {
    expectRefusal(
      { cnic: example.cnic.replaceAll("-", "") },
      /(?=.*cnic)(?=.*(?:dash|hyphen|[0-9Xx]{5}-[0-9Xx]{7}-[0-9Xx]))/i,
    );
  });

  it("R3-a accepts an 11-digit phone starting with 03", () => {
    expectSaved();
  });

  it("R3-b refuses a 10-digit phone", () => {
    expectRefusal({ phone: "0300123456" }, /(?=.*phone)(?=.*(?:11|eleven).*digit)/i);
  });

  it("R3-c refuses a 12-digit phone", () => {
    expectRefusal({ phone: "030012345678" }, /(?=.*phone)(?=.*(?:11|eleven).*digit)/i);
  });

  it("R3-d refuses a phone starting with 04", () => {
    expectRefusal({ phone: "04001234567" }, /(?=.*phone)(?=.*(?:start|begin|prefix).*03)/i);
  });
});

describe("Family area and member count", () => {
  it.each([
    ["R4-a", "Naya Nazimabad"],
    ["R4-b", "Orangi"],
    ["R4-c", "Korangi"],
    ["R4-d", "Lyari"],
    ["R4-e", "Malir"],
  ])("%s saves %s as the area", (_id, area) => {
    expectSaved({ area });
  });

  it("R4-f refuses Example Colony", () => {
    expectRefusal({ area: "Example Colony" }, /area/i);
  });

  it.each([
    ["R5-a", 1],
    ["R5-b", 2],
    ["R5-c", 19],
    ["R5-d", 20],
  ])("%s saves a family with %i members", (_id, members) => {
    expectSaved({ members });
  });

  it.each([
    ["R5-e", 0],
    ["R5-f", 21],
  ])("%s refuses %i members and explains the allowed range", (_id, members) => {
    expectRefusal({ members }, /\b1\b.*\b20\b/);
  });

  it("R5-g refuses a fractional member count", () => {
    expectRefusal({ members: 2.5 }, /whole number|integer/i);
  });
});

describe("Family income and duplicates", () => {
  it("R6-a saves a whole monthly income in rupees", () => {
    expectSaved({ income: 25_000 });
  });

  it("R6-b refuses fractional rupees", () => {
    expectRefusal({ income: 25_000.50 }, /(?=.*(?:whole number|integer))(?=.*rupee)/i);
  });

  it("R7-a refuses a duplicate CNIC and preserves the original family", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(example)).toMatchObject({ ok: true });
    const original = structuredClone(desk.getFamily(example.cnic));
    const snapshot = structuredClone(desk.getData());

    expect(desk.registerFamily({ ...example, name: "Mira Sample" })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/(?=.*CNIC)(?=.*(?:duplicate|already registered))/i),
    });
    expect(desk.getFamily(example.cnic)).toEqual(original);
    expect(desk.getData()).toEqual(snapshot);
  });
});


it("round-trips saved families without sharing state between desks or snapshots", () => {
  const original = { ...example, status: "eligible" as const };
  const seed = { families: [{ ...original }] };
  const first = createRationDesk(seed);
  const second = createRationDesk(first.getData());
  const empty = createRationDesk();

  seed.families[0].name = "Mira Sample";
  const lookup = first.getFamily(example.cnic);
  expect(lookup).toEqual(original);
  if (!lookup) throw new Error("Missing saved family");
  lookup.name = "Mira Sample";

  const snapshot = first.getData() as { families: FamilyInput[] };
  snapshot.families[0].name = "Mira Sample";
  expect(first.getFamily(example.cnic)).toEqual(original);
  expect(second.getFamily(example.cnic)).toEqual(original);
  expect(empty.getFamily(example.cnic)).toBeUndefined();
});

describe("Approved registration decisions", () => {
  it.each([
    ["R1-d", { name: "  Nila Example  " }],
    ["R2-d", { cnic: `  ${example.cnic}  ` }],
    ["R3-e", { phone: "  03001234567  " }],
  ])("%s saves normalized input", (_id, overrides) => {
    const desk = createRationDesk();
    expect(desk.registerFamily({ ...example, ...overrides }).ok).toBe(true);
    expect(desk.getFamily(example.cnic)).toMatchObject(example);
  });

  it("R1-e refuses a name containing only spaces", () => {
    expectRefusal({ name: "   " }, /name.*required/i);
  });

  it("R4-g refuses a lowercase area", () => {
    expectRefusal({ area: "lyari" }, /area/i);
  });

  it("R6-e saves a family with zero income as eligible", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily({ ...example, income: 0 })).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily(example.cnic)).toMatchObject({ income: 0, status: "eligible" });
  });

  it("R6-f refuses negative income", () => {
    expectRefusal({ income: -1 }, /income.*(?:negative|at least zero|nonnegative)/i);
  });

  it("R6-g accepts a large whole income", () => {
    expectSaved({ income: 100_000_000 });
  });

  it("R7-b treats a padded CNIC as a duplicate of the saved CNIC", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(example).ok).toBe(true);
    const before = structuredClone(desk.getData());
    expect(desk.registerFamily({
      ...example,
      name: "Mira Sample",
      cnic: `  ${example.cnic}  `,
    })).toMatchObject({ ok: false, error: expect.stringMatching(/duplicate|already registered/i) });
    expect(desk.getData()).toEqual(before);
  });
});


it("projects saved families with their identifiers masked", () => {
  const desk = createRationDesk();
  expect(desk.registerFamily(example).ok).toBe(true);
  expect(maskCnic(example.cnic)).toBe("42101-*******-1");
  expect(familyListRows(desk.getData())).toEqual([
    { name: "Nila Example", cnic: "42101-*******-1", status: "eligible" },
  ]);
});


it("retains the last saved family after a failed storage write", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
  expect(submitFamily(storage, example).ok).toBe(true);
  const before = new Map(data);
  const failedStorage = {
    getItem: storage.getItem,
    setItem: () => { throw new Error("Storage unavailable"); },
  };
  expect(submitFamily(failedStorage, {
    ...example, cnic: ["42101", "0000124", "1"].join("-"),
  }).ok).toBe(false);
  expect(data).toEqual(before);
  expect(loadFamilyRows({ getItem: storage.getItem })).toEqual([
    { name: "Nila Example", cnic: "42101-*******-1", status: "eligible" },
  ]);
});
