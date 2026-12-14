import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { submitDistribution } from "@/app/distribution-storage";
import { family, issue, memoryStorage, readDesk, small, stockedDesk, zeroAreas } from "./04-report-fixtures";

beforeEach(() => vi.useFakeTimers().setSystemTime(new Date("2028-10-01T12:00:00Z")));
afterEach(() => vi.useRealTimers());

it("R22-01 counts the first and last days of the selected month only", () => {
  const families = [family(1), family(2), family(3), family(4)];
  const storage = memoryStorage(stockedDesk(families).getData());
  const dates = ["2026-05-31", "2026-06-01", "2026-06-30", "2026-07-01"];
  families.forEach((entry, index) => issue(storage, entry, dates[index]));
  const report = readDesk(storage).getMonthlyReport("2026-06");
  expect(report.familiesServed).toBe(2);
  expect(report.notServed).toEqual([families[0].cnic, families[3].cnic]);
});

it("R22-02 separates calendar years and the December to January boundary", () => {
  const families = [family(1), family(2), family(3)];
  const storage = memoryStorage(stockedDesk(families).getData());
  issue(storage, families[0], "2025-12-31");
  issue(storage, families[1], "2026-01-01");
  issue(storage, families[2], "2026-12-01");
  const report = readDesk(storage).getMonthlyReport("2025-12");
  expect(report.familiesServed).toBe(1);
  expect(report.notServed).toEqual([families[1].cnic, families[2].cnic]);
});

it("R22-03 counts a backdated leap-day issue in its recorded month", () => {
  vi.setSystemTime(new Date("2028-03-15T10:00:00Z"));
  const entry = family(1);
  const storage = memoryStorage(stockedDesk([entry]).getData());
  issue(storage, entry, "2028-02-29");
  const desk = readDesk(storage);
  expect(desk.getMonthlyReport("2028-02").familiesServed).toBe(1);
  expect(desk.getMonthlyReport("2028-03").familiesServed).toBe(0);
});

it("R22-04 counts only successful saved distributions in all aggregates", () => {
  const served = family(1);
  const refused = family(2, { income: 40000, area: "Orangi" });
  const unsaved = family(3, { members: 5, area: "Malir" });
  const storage = memoryStorage(stockedDesk([served, refused, unsaved]).getData());
  issue(storage, served, "2026-06-01");
  expect(submitDistribution(storage, refused.cnic, "2026-06-02").ok).toBe(false);
  const previous = storage.saved();
  storage.setItem.mockImplementationOnce(() => { throw new Error("Storage unavailable"); });
  expect(submitDistribution(storage, unsaved.cnic, "2026-06-03").ok).toBe(false);
  expect(storage.saved()).toBe(previous);
  expect(readDesk(storage).getMonthlyReport("2026-06")).toEqual({
    familiesServed: 1,
    byArea: { ...zeroAreas, Lyari: 1 },
    stockUsed: small,
    notServed: [unsaved.cnic],
  });
});

it("R23-01 includes all five saved distribution areas and zero counts", () => {
  const lyari = family(1);
  const orangi = family(2, { area: "Orangi" });
  const storage = memoryStorage(stockedDesk([lyari, orangi]).getData());
  issue(storage, lyari, "2026-06-01");
  issue(storage, orangi, "2026-06-02");
  const snapshot = JSON.parse(storage.saved());
  // Verify that the historical area comes from the distribution, not the current register.
  snapshot.families[0].area = "Malir";
  const report = readDesk(memoryStorage(snapshot)).getMonthlyReport("2026-06");
  expect(report.byArea).toEqual({ ...zeroAreas, Lyari: 1, Orangi: 1 });
  expect(Object.values(report.byArea).reduce((sum, count) => sum + count, 0)).toBe(report.familiesServed);
});

it("R24-01 sums recorded item quantities without counting stock receipts or other months", () => {
  const smallFamily = family(1);
  const largeFamily = family(2, { members: 5 });
  const storage = memoryStorage(stockedDesk([smallFamily, largeFamily]).getData());
  issue(storage, smallFamily, "2026-06-01");
  issue(storage, largeFamily, "2026-06-02");
  const desk = readDesk(storage);
  expect(desk.addStock("flour", 100).ok).toBe(true);
  const restocked = memoryStorage(desk.getData());
  issue(restocked, largeFamily, "2026-07-01");
  expect(readDesk(restocked).getMonthlyReport("2026-06").stockUsed).toEqual({
    flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6,
  });
});

it("R25-01 includes only current eligible families without a selected-month collection", () => {
  const june = family(1);
  const may = family(2);
  const review = family(3, { income: 40000 });
  const ineligible = family(4, { income: 50000 });
  const storage = memoryStorage(stockedDesk([june, may, review, ineligible]).getData());
  issue(storage, june, "2026-06-01");
  issue(storage, may, "2026-05-01");
  expect(readDesk(storage).getMonthlyReport("2026-06").notServed).toEqual([may.cnic]);
});

