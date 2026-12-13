
/// <reference types="vite/client" />

import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createRationDesk, type FamilyInput, type Result, type Status } from "@/lib/ration-desk";

const example = {
  name: "Nila Example",
  cnic: ["42101", "0000123", "1"].join("-"),
  phone: "03001234567",
  area: "Lyari",
  members: "2",
  income: "16000",
};

type FormValues = typeof example;
type Outcome = Result<{ status: Status }>;
type StoragePort = Pick<Storage, "getItem" | "setItem">;
type FamilyRow = { name: string; cnic: string; status: Status };
type Adapter = {
  loadFamilyRows(storage: Pick<Storage, "getItem">): FamilyRow[];
};
type View = {
  submitFamilyForm(storage: StoragePort, values: FormValues): Outcome;
  FamilyFeedback: ComponentType<{ result: Outcome }>;
  FamilyList: ComponentType<{ families: FamilyRow[] }>;
};

const adapters = import.meta.glob<Adapter>("../app/families-storage.ts", { eager: true });
const views = import.meta.glob<View>("../app/families.tsx", { eager: true });

function setup() {
  const adapter = adapters["../app/families-storage.ts"];
  const view = views["../app/families.tsx"];
  if (!adapter || !view) throw new Error("Families storage adapter and screen are not built yet");

  const saved = new Map<string, string>();
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { saved.set(key, value); }),
  };
  const submit = (values: Partial<FormValues> = {}) =>
    view.submitFamilyForm(storage, { ...example, ...values });
  const rows = () => adapter.loadFamilyRows(storage);
  const feedback = (result: Outcome) =>
    renderToStaticMarkup(createElement(view.FamilyFeedback, { result }));
  const list = () => renderToStaticMarkup(createElement(view.FamilyList, { families: rows() }));
  return { saved, storage, submit, rows, feedback, list };
}

describe("Registration income messages", () => {
  it.each([
    ["R6-c", "", /monthly.*income.*required|required.*monthly.*income/i],
    ["R6-d", "unknown", /(?=.*whole number)(?=.*rupee)/i],
  ])("%s refuses income %j with a clear message", (_id, income, message) => {
    const app = setup();
    const result = app.submit({ income });

    expect(result.ok).toBe(false);
    expect(app.feedback(result)).toMatch(message);
    expect(app.storage.setItem).not.toHaveBeenCalled();
    expect(app.rows()).toEqual([]);
  });
});

describe("Eligibility thresholds", () => {
  // These are the exact-quotient examples in the spec. Rounding is unresolved.
  it.each([
    ["R8-a", "15999", "eligible", />Eligible</i],
    ["R8-b", "16000", "eligible", />Eligible</i],
    ["R8-c", "16001", "review", />Review</i],
    ["R8-d", "23999", "review", />Review</i],
    ["R8-e", "24000", "review", />Review</i],
    ["R8-f", "24001", "not_eligible", />Not eligible</i],
  ])("%s saves and displays the status for Rs %s and two members", (id, income, status, label) => {
    const app = setup();
    const result = app.submit({ income });

    expect(result).toEqual({ ok: true, status });
    expect(app.storage.setItem).toHaveBeenCalledTimes(1);
    expect(app.rows()).toMatchObject([{ name: example.name, status }]);
    const markup = app.feedback(result);
    expect(markup).toMatch(label);
    if (id === "R8-c") expect(markup).toMatch(/supervisor.*before.*ration/i);
  });
});

describe("CNIC display", () => {
  it("R9-a shows the family name, status, and masked CNIC in the list", () => {
    const app = setup();
    expect(app.submit().ok).toBe(true);

    const markup = app.list();
    expect(markup).toContain("Nila Example");
    expect(markup).toMatch(/eligible/i);
    expect(markup).toContain("42101-*******-1");
    expect(markup).not.toContain(example.cnic);
  });

  it("R9-b explains a duplicate without showing the full CNIC", () => {
    const app = setup();
    expect(app.submit().ok).toBe(true);

    const result = app.submit({ name: "Mira Sample" });
    expect(result.ok).toBe(false);
    const markup = app.feedback(result);
    expect(markup).toMatch(/(?=.*CNIC)(?=.*(?:duplicate|already registered))/i);
    expect(markup).not.toContain(example.cnic);
  });
});

describe("Refused registration leaves storage and the family list unchanged", () => {
  it.each([
    [
      "R10-a",
      { name: "Mira Sample", cnic: ["42101", "0000124", "1"].join("-"), phone: "0300123456" },
      /(?=.*phone)(?=.*11.*digit)/i,
    ],
    [
      "R10-b",
      { name: "Mira Sample", income: "20000" },
      /(?=.*CNIC)(?=.*(?:duplicate|already registered))/i,
    ],
  ])("%s refuses the submission without changing the saved family", (_id, values, message) => {
    const app = setup();
    expect(app.submit()).toEqual({ ok: true, status: "eligible" });
    const beforeRows = structuredClone(app.rows());
    const beforeList = app.list();
    const beforeStorage = new Map(app.saved);
    const original: FamilyInput = { ...example, members: 2, income: 16_000 };
    app.storage.setItem.mockClear();

    const result = app.submit(values);
    expect(result.ok).toBe(false);
    expect(app.feedback(result)).toMatch(message);
    expect(app.storage.setItem).not.toHaveBeenCalled();
    expect(app.saved).toEqual(beforeStorage);
    expect(app.rows()).toEqual(beforeRows);
    expect(app.list()).toBe(beforeList);
    const snapshots = [...app.saved.values()];
    expect(snapshots).toHaveLength(1);
    const restored = createRationDesk(JSON.parse(snapshots[0]));
    expect(restored.getFamily(example.cnic)).toEqual({ ...original, status: "eligible" });
  });
});

it("R10-c displays only the first clear validation error and saves nothing", () => {
  const app = setup();
  const result = app.submit({ name: "", phone: "0300123456" });
  expect(result).toEqual({ ok: false, error: expect.stringMatching(/name.*required/i) });
  const markup = app.feedback(result);
  expect(markup).toMatch(/name.*required/i);
  expect(markup).not.toMatch(/phone|11 digits/i);
  expect(app.storage.setItem).not.toHaveBeenCalled();
  expect(app.rows()).toEqual([]);
});
