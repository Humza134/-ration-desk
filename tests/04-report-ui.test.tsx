import { submitDistribution } from "@/app/distribution-storage";
import { loadFamilyRows, submitFamily } from "@/app/families-storage";
import { loadStockView, submitStock } from "@/app/stock-storage";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { family, issue, memoryStorage, readDesk, small, stockedDesk, zero, zeroAreas } from "./04-report-fixtures";
import { captureDownload, expectDownloadEnabled, markup, selectReport } from "./04-report-screen";

beforeEach(() => vi.useFakeTimers().setSystemTime(new Date("2026-10-01T12:00:00Z")));
afterEach(() => vi.useRealTimers());

it("MONTH-01 defaults to the Karachi month across a year boundary", () => {
  const instant = new Date("2026-12-31T19:15:00Z");
  vi.setSystemTime(instant);
  expect(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "long" }).format(instant))
    .toBe("December");
  const selection = selectReport(memoryStorage(stockedDesk([]).getData()));
  expect(selection.month).toBe("2027-01");
  expect(selection.report?.familiesServed).toBe(0);
  const html = markup(selection);
  const picker = html.match(/<select\b[^>]*>|<input\b[^>]*type="month"[^>]*>/i);
  expect(picker).not.toBeNull();
  const fieldId = picker![0].match(/\bid="([^"]+)"/)?.[1];
  expect(html).toMatch(/<label\b[^>]*>[^<]*month|aria-label="[^"]*month/i);
  if (fieldId && html.includes("for=")) expect(html).toContain('for="' + fieldId + '"');
  expect(html).toMatch(/January 2027|2027-01/);
});

it("MONTH-02 updates every section for past and current selections", () => {
  vi.setSystemTime(new Date("2026-06-30T15:00:00Z"));
  const may = family(1);
  const orangi = family(2, { area: "Orangi" });
  const malir = family(3, { area: "Malir", members: 5 });
  const storage = memoryStorage(stockedDesk([may, orangi, malir]).getData());
  issue(storage, may, "2026-05-31");
  issue(storage, orangi, "2026-06-01");
  issue(storage, malir, "2026-06-30");
  const maySelection = selectReport(storage, "2026-05");
  expect(maySelection).toMatchObject({
    month: "2026-05",
    report: {
      familiesServed: 1,
      byArea: { ...zeroAreas, Lyari: 1 },
      stockUsed: small,
      unservedFamilies: [{ name: orangi.name }, { name: malir.name }],
    },
  });
  expect(markup(maySelection)).toMatch(/May 2026|2026-05/);
  const juneSelection = selectReport(storage, "2026-06");
  expect(juneSelection).toMatchObject({
    month: "2026-06",
    report: {
      familiesServed: 2,
      byArea: { ...zeroAreas, Orangi: 1, Malir: 1 },
      stockUsed: { flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6 },
      unservedFamilies: [{ name: may.name }],
    },
  });
  expect(markup(juneSelection)).toMatch(/June 2026|2026-06/);
});

it("MONTH-03 rejects a future month and blocks download", () => {
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  const selection = selectReport(memoryStorage(stockedDesk([]).getData()), "2026-07");
  expect(selection.error).toMatch(/future/i);
  expect(selection.report).toBeUndefined();
  expect(markup(selection)).toMatch(/future/i);
  expectDownloadEnabled(selection, false);
  expect(captureDownload(selection)).toBeUndefined();
});

it("MONTH-04 clears stale values and blocks download for a blank month", () => {
  const storage = memoryStorage(stockedDesk([family(1)]).getData());
  expectDownloadEnabled(selectReport(storage, "2026-06"), true);
  const cleared = selectReport(storage, "");
  expect(cleared.error).toMatch(/month/i);
  expect(cleared.report).toBeUndefined();
  expect(markup(cleared)).not.toContain(family(1).name);
  expectDownloadEnabled(cleared, false);
  expect(captureDownload(cleared)).toBeUndefined();
});

it("MONTH-05 rejects malformed months and restores download for a valid month", () => {
  const storage = memoryStorage(stockedDesk([family(1)]).getData());
  expectDownloadEnabled(selectReport(storage, "2026-06"), true);
  for (const value of ["2026-13", "June"]) {
    const invalid = selectReport(storage, value);
    expect(invalid.error).toMatch(/month/i);
    expect(invalid.report).toBeUndefined();
    expect(markup(invalid)).not.toContain(family(1).name);
    expectDownloadEnabled(invalid, false);
    expect(captureDownload(invalid)).toBeUndefined();
  }
  const restored = selectReport(storage, "2026-06");
  expect(restored.report?.unservedFamilies).toHaveLength(1);
  expectDownloadEnabled(restored, true);
  expect(captureDownload(restored)?.filename).toBe("ration-desk-report-2026-06.csv");
});

it("R24-02 shows zero totals with units and keeps download available", () => {
  const storage = memoryStorage(stockedDesk([]).getData());
  const selection = selectReport(storage, "2026-08");
  expect(selection.report).toMatchObject({ familiesServed: 0, byArea: zeroAreas, stockUsed: zero });
  const html = markup(selection);
  expect(html).toMatch(/0\s*(?:<\/[^>]+>\s*<[^>]+>\s*)*kg/i);
  expect(html).toMatch(/0\s*(?:<\/[^>]+>\s*<[^>]+>\s*)*litres/i);
  for (const label of [...Object.keys(zeroAreas), ...Object.keys(zero)]) {
    expect(html).toMatch(new RegExp(label, "i"));
  }
  expectDownloadEnabled(selection, true);
});

it("R25-02 shows later registrations in the historical report with the eligibility explanation", () => {
  const desk = stockedDesk([]);
  vi.setSystemTime(new Date("2026-07-12T12:00:00Z"));
  const later = family(1);
  expect(desk.registerFamily(later).ok).toBe(true);
  const selection = selectReport(memoryStorage(desk.getData()), "2026-06");
  expect(selection.report?.unservedFamilies).toEqual([{ name: later.name, cnic: "42101-*******-1" }]);
  const html = markup(selection);
  expect(html).toContain(later.name);
  expect(html).toMatch(/currently eligible families with no recorded collection/i);
  expect(html).toMatch(/registered after/i);
  expect(html).toMatch(/registration dates/i);
  expect(html).toMatch(/eligibility history/i);
  expect(html).toMatch(/unavailable|not (?:available|recorded|stored)/i);
});

it("R25-03 matches distinct registered CNICs despite identical displayed masks", () => {
  const served = family(1, { name: "Nila Example" });
  const unserved = family(2, { name: served.name });
  const storage = memoryStorage(stockedDesk([served, unserved]).getData());
  issue(storage, served, "2026-06-08");
  const selection = selectReport(storage, "2026-06");
  expect(selection.report?.familiesServed).toBe(1);
  expect(selection.report?.unservedFamilies).toEqual([{ name: unserved.name, cnic: "42101-*******-1" }]);
  expect(readDesk(storage).getMonthlyReport("2026-06").notServed).toEqual([unserved.cnic]);
  const html = markup(selection);
  expect(html).toContain("42101-*******-1");
  expect(html).not.toContain(served.cnic);
  expect(html).not.toContain(unserved.cnic);
});

it("R25-04 lists masked eligible families in registration order in a zero-distribution month", () => {
  const first = family(8, { cnic: "42202-0000008-2" });
  const second = family(1);
  const storage = memoryStorage(stockedDesk([first, second]).getData());
  const selection = selectReport(storage, "2026-08");
  expect(selection.report?.familiesServed).toBe(0);
  expect(selection.report?.unservedFamilies).toEqual([
    { name: first.name, cnic: "42202-*******-2" },
    { name: second.name, cnic: "42101-*******-1" },
  ]);
  const html = markup(selection);
  expect(html).toContain(first.name);
  expect(html).toContain(second.name);
  expect(html.indexOf(first.name)).toBeLessThan(html.indexOf(second.name));
  expect(html).toContain("42202-*******-2");
  expect(html).toContain("42101-*******-1");
});

it("R25-05 shows an empty unserved list message when all eligible families collected", () => {
  const entry = family(1);
  const storage = memoryStorage(stockedDesk([entry]).getData());
  issue(storage, entry, "2026-06-08");
  const selection = selectReport(storage, "2026-06");
  expect(selection.report?.unservedFamilies).toEqual([]);
  expect(markup(selection)).toMatch(/no (?:currently )?eligible famil|all (?:currently )?eligible famil/i);
});

it("COMPAT-01 reports and exports legacy data without distribution history or writes", async () => {
  const entry = family(1);
  const legacy = JSON.parse(JSON.stringify(stockedDesk([entry]).getData()));
  delete legacy.distributions;
  const storage = memoryStorage(legacy);
  const before = storage.saved();
  const selection = selectReport(storage, "2026-06");
  expect(selection.report).toEqual({
    familiesServed: 0, byArea: zeroAreas, stockUsed: zero,
    unservedFamilies: [{ name: entry.name, cnic: "42101-*******-1" }],
  });
  expect(markup(selection)).toContain(entry.name);
  const download = captureDownload(selection);
  expect(download?.filename).toBe("ration-desk-report-2026-06.csv");
  const csv = await download!.blob.text();
  expect(csv).toContain(entry.name);
  expect(csv).toContain("42101-*******-1");
  expect(csv.split(/\r?\n/).filter((line) => /^(?:"2026-06"|2026-06),(?:"(?:Total|Area|Stock)"|Total|Area|Stock),/.test(line)))
    .toHaveLength(11);
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(storage.saved()).toBe(before);
});

it("COMPAT-02 preserves saved data and existing desk workflows across reports downloads and refresh", async () => {
  const first = family(1);
  const second = family(2);
  const refreshedFamily = family(3);
  const storage = memoryStorage(stockedDesk([first, second]).getData());
  expect(issue(storage, first, "2026-06-01").slip).toBe("RD-000001");
  expect(issue(storage, second, "2026-07-01").slip).toBe("RD-000002");
  const before = storage.saved();
  const familyRows = loadFamilyRows(storage);
  const stock = loadStockView(storage);
  storage.setItem.mockClear();

  expect(selectReport(storage, "2026-06").report?.familiesServed).toBe(1);
  const july = selectReport(storage, "2026-07");
  expect(july.report?.familiesServed).toBe(1);
  expect(captureDownload(july)?.filename).toBe("ration-desk-report-2026-07.csv");
  const reopened = { getItem: storage.getItem, setItem: storage.setItem };
  expect(selectReport(reopened, "2026-07")).toEqual(july);
  expect(storage.setItem).not.toHaveBeenCalled();
  expect(storage.saved()).toBe(before);
  expect(loadFamilyRows(reopened)).toEqual(familyRows);
  expect(loadStockView(reopened)).toEqual(stock);

  expect(submitFamily(reopened, first).ok).toBe(false);
  expect(submitFamily(reopened, refreshedFamily).ok).toBe(true);
  expect(submitStock(reopened, "oil", 0).ok).toBe(false);
  expect(submitStock(reopened, "oil", 5).ok).toBe(true);
  expect(loadStockView(reopened).balances.oil).toBe(stock.balances.oil + 5);
  expect(submitDistribution(reopened, second.cnic, "2026-07-02").ok).toBe(false);
  expect(issue(storage, refreshedFamily, "2026-07-02").slip).toBe("RD-000003");
});

