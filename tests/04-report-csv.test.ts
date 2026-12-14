import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { family, issue, memoryStorage, stockedDesk } from "./04-report-fixtures";
import { captureDownload, markup, selectReport } from "./04-report-screen";

beforeEach(() => vi.useFakeTimers().setSystemTime(new Date("2026-10-01T12:00:00Z")));
afterEach(() => vi.useRealTimers());

const headers = ["Month", "Row type", "Area", "Item", "Unit", "Value", "Head of family", "Masked CNIC"];
const areas = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"];
const items = ["Flour", "Rice", "Sugar", "Oil", "Daal"];

function parseCsv(csv: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y;
  while (field.lastIndex < csv.length) {
    const match = field.exec(csv);
    if (!match) throw new Error("Invalid CSV field");
    const [, quoted, unquoted, separator] = match;
    row.push(quoted === undefined ? unquoted : quoted.replaceAll('""', '"'));
    if (separator !== ",") {
      rows.push(row);
      row = [];
    } else if (field.lastIndex === csv.length) {
      rows.push([...row, ""]);
    }
  }
  return rows;
}

async function readDownload(selection: ReturnType<typeof selectReport>) {
  const download = captureDownload(selection);
  expect(download, "Expected the selected report to download").toBeDefined();
  const text = await download!.blob.text();
  const [header, ...rows] = parseCsv(text);
  expect(header).toEqual(headers);
  for (const row of rows) expect(row).toHaveLength(headers.length);
  return { filename: download!.filename, text, rows };
}

function juneFixture() {
  const small = family(1);
  const large = family(2, { area: "Orangi", members: 5 });
  const unserved = family(3);
  const storage = memoryStorage(stockedDesk([small, large, unserved]).getData());
  issue(storage, small, "2026-06-01");
  issue(storage, large, "2026-06-02");
  return { storage, unserved };
}

it("R26-01 downloads the named CSV with eight headers and accurate selected-month rows", async () => {
  const { storage, unserved } = juneFixture();
  const report = selectReport(storage, "2026-06");
  const file = await readDownload(report);
  expect(file.filename).toBe("ration-desk-report-2026-06.csv");
  expect(file.rows).toHaveLength(12);
  expect(file.rows.every(([month]) => month === "2026-06")).toBe(true);
  const byType = (type: string) => file.rows.filter((row) => row[1] === type);
  expect(byType("Total")).toEqual([["2026-06", "Total", "", "", "", "2", "", ""]]);
  expect(byType("Area")).toEqual(expect.arrayContaining(areas.map((area, index) =>
    ["2026-06", "Area", area, "", "", ["0", "1", "0", "1", "0"][index], "", ""],
  )));
  const stock = byType("Stock").map((row) => row.map((cell, index) => index === 3 ? cell.toLowerCase() : cell));
  expect(stock).toEqual(expect.arrayContaining(items.map((item, index) =>
    ["2026-06", "Stock", "", item.toLowerCase(), item === "Oil" ? "litres" : "kg",
      ["30", "15", "6", "6", "6"][index], "", ""],
  )));
  expect(byType("Unserved family")).toEqual([
    ["2026-06", "Unserved family", "", "", "", "", unserved.name, "42101-*******-1"],
  ]);
});

it("R26-02 downloads eleven zero rows for the newly selected empty month", async () => {
  const { storage } = juneFixture();
  const saved = JSON.parse(storage.saved());
  saved.families = saved.families.map((entry: { status: string }) => ({ ...entry, status: "review" }));
  const deskStorage = memoryStorage(saved);
  expect(selectReport(deskStorage, "2026-06").report?.familiesServed).toBe(2);
  const august = await readDownload(selectReport(deskStorage, "2026-08"));
  expect(august.filename).toBe("ration-desk-report-2026-08.csv");
  expect(august.rows).toHaveLength(11);
  expect(august.rows.every((row) => row[0] === "2026-08" && row[5] === "0")).toBe(true);
  expect(august.rows.filter((row) => row[1] === "Total")).toHaveLength(1);
  expect(august.rows.filter((row) => row[1] === "Area").map((row) => row[2]).sort()).toEqual([...areas].sort());
  expect(august.rows.filter((row) => row[1] === "Stock").map((row) => row[3].toLowerCase()).sort())
    .toEqual(items.map((item) => item.toLowerCase()).sort());
  expect(august.rows.some((row) => row[1] === "Unserved family")).toBe(false);
  expect(august.text).not.toContain("2026-06");
});

it("R26-03 round-trips a family name with commas quotes and line breaks", async () => {
  const entry = family(1, { name: 'Nila, "Example"\r\nSecond line' });
  const storage = memoryStorage(stockedDesk([entry]).getData());
  const file = await readDownload(selectReport(storage, "2026-06"));
  expect(file.rows).toHaveLength(12);
  expect(file.rows.filter((row) => row[1] === "Unserved family")).toEqual([
    ["2026-06", "Unserved family", "", "", "", "", entry.name, "42101-*******-1"],
  ]);
});

it("R26-04 exports formula-like names as literal cells including leading control characters", async () => {
  const names = ["=1+1", "+1+1", "-1+1", "@SUM(1,1)", "\u0001\t =1+1", "\t =2+2"];
  const storage = memoryStorage(stockedDesk(names.map((name, index) => family(index + 1, { name }))).getData());
  // Exercise a leading tab present in a saved value independently of current registration trimming.
  const snapshot = JSON.parse(storage.saved());
  snapshot.families[5].name = names[5];
  const file = await readDownload(selectReport(memoryStorage(snapshot), "2026-06"));
  expect(file.rows).toHaveLength(11 + names.length);
  const unserved = file.rows.filter((row) => row[1] === "Unserved family");
  expect(unserved).toHaveLength(names.length);
  unserved.forEach((row, index) => {
    expect(row[6][0]).toBe("'");
    expect(row[6].slice(1)).toBe(names[index]);
    expect(row[7]).toBe("42101-*******-1");
  });
});

it("R26-05 masks identifiers in the view and export and excludes phone and income", async () => {
  const entry = family(1, { phone: "03123456789", income: 27193 });
  const storage = memoryStorage(stockedDesk([entry]).getData());
  const selection = selectReport(storage, "2026-06");
  const html = markup(selection);
  expect(html).toContain("42101-*******-1");
  expect(html).not.toContain(entry.cnic);
  const file = await readDownload(selection);
  expect(file.rows.filter((row) => row[1] === "Unserved family")).toEqual([
    ["2026-06", "Unserved family", "", "", "", "", entry.name, "42101-*******-1"],
  ]);
  for (const forbidden of [entry.cnic, entry.phone, String(entry.income)]) {
    expect(file.text).not.toContain(forbidden);
  }
  expect(file.text).not.toMatch(/\b(phone|income)\b/i);
});

