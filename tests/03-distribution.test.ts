import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createRationDesk, ITEMS, type FamilyInput, type Item, type RationDesk } from "@/lib/ration-desk";

const first = "42101-0000123-1";
const second = "42101-0000124-2";
const unknown = "42101-0000125-3";
const today = "2026-12-13";
const small = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const large = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
const ample = { flour: 100, rice: 50, sugar: 20, oil: 20, daal: 20 };
const requiredCnic = "Enter the family's CNIC.";
const malformed = "Enter a CNIC with 5 digits, a dash, 7 digits, a dash, and 1 digit.";
const invalidDate = "Enter a valid distribution date.";
const duplicate = "This family has already collected ration for that month.";
const oilShort = "Not enough oil for the Small package. Required 2 litres, available 1 litre.";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T10:00:00Z"));
});

afterEach(() => vi.useRealTimers());

function register(desk: RationDesk, input: Partial<FamilyInput> = {}) {
  return desk.registerFamily({
    name: "Nila Example",
    cnic: first,
    phone: "03001234567",
    area: "Lyari",
    members: 2,
    income: 16000,
    ...input,
  });
}

function addStock(desk: RationDesk, stock: Record<Item, number>) {
  for (const item of ITEMS) {
    if (stock[item] > 0) expect(desk.addStock(item, stock[item])).toEqual({ ok: true });
  }
}

function deskWithFamily(input: Partial<FamilyInput> = {}, stock = ample) {
  const desk = createRationDesk();
  expect(register(desk, input)).toMatchObject({ ok: true });
  addStock(desk, stock);
  return desk;
}

function reload(desk: RationDesk) {
  return createRationDesk(JSON.parse(JSON.stringify(desk.getData())));
}

function expectRefusal(desk: RationDesk, cnic: string, date: string, error: string, next = "RD-000001") {
  const prior = structuredClone(desk.getData());
  const balances = desk.getStock();
  const warnings = desk.getLowStockItems();
  expect(desk.distribute(cnic, date)).toEqual({ ok: false, error });
  expect(desk.getData()).toEqual(prior);
  expect(desk.getStock()).toEqual(balances);
  expect(desk.getLowStockItems()).toEqual(warnings);

  const retry = reload(desk);
  expect(register(retry, { cnic: unknown })).toMatchObject({ ok: true });
  addStock(retry, small);
  const current = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  expect(retry.distribute(unknown, current)).toEqual({ ok: true, slip: next, package: small });
}

it("R16-a issues ration at the eligibility income limit", () => {
  const desk = deskWithFamily();
  expect(desk.getFamily(first)?.status).toBe("eligible");
  expect(desk.distribute(first, today)).toEqual({ ok: true, slip: "RD-000001", package: small });
});

it("R16-b refuses a family in review with the supervisor message", () => {
  const desk = deskWithFamily({ income: 24000 });
  expect(desk.getFamily(first)?.status).toBe("review");
  expectRefusal(desk, first, today, "This family needs a supervisor's review before receiving ration.");
});

it("R16-c refuses a not-eligible family", () => {
  const desk = deskWithFamily({ income: 24001 });
  expect(desk.getFamily(first)?.status).toBe("not_eligible");
  expectRefusal(desk, first, today, "This family is not eligible to receive ration.");
});

it("R17-a refuses an unregistered CNIC", () => {
  expectRefusal(deskWithFamily(), unknown, today, "This CNIC is not registered.");
});

it("R17-b requires a CNIC when the field contains only spaces", () => {
  expectRefusal(deskWithFamily(), "   ", today, requiredCnic);
});


it("R17-c refuses a malformed CNIC without echoing it", () => {
  expectRefusal(deskWithFamily(), "42101-000123-1", today, malformed);
});

it("R17-d reports the malformed CNIC before the missing date", () => {
  expectRefusal(deskWithFamily(), "42101-000123-1", "", malformed);
});

it("R17-e reports the invalid date before the unregistered CNIC", () => {
  expectRefusal(deskWithFamily(), unknown, "2026-02-29", invalidDate);
});

it("R18-j requires a distribution date", () => {
  expectRefusal(deskWithFamily(), first, "", "Enter a distribution date.");
});

it("R18-k rejects a nonexistent date", () => {
  expectRefusal(deskWithFamily(), first, "2026-02-29", invalidDate);
});


it("R18-a blocks a same-month duplicate after reloading and trimming the CNIC", () => {
  const desk = deskWithFamily();
  expect(desk.distribute(first, "2026-01-01")).toEqual({ ok: true, slip: "RD-000001", package: small });
  const restored = reload(desk);
  expect(restored.getData()).toEqual(desk.getData());
  expectRefusal(restored, `  ${first}  `, "2026-01-31", duplicate, "RD-000002");
});

it("R18-b allows collection across a calendar month boundary", () => {
  const desk = deskWithFamily();
  expect(desk.distribute(first, "2026-11-30").ok).toBe(true);
  expect(desk.distribute(first, "2026-12-01").ok).toBe(true);
});

it("R18-c allows collection across a calendar year boundary", () => {
  vi.setSystemTime(new Date("2026-12-31T19:15:00Z"));
  const desk = deskWithFamily();
  expect(desk.distribute(first, "2026-12-31").ok).toBe(true);
  expect(desk.distribute(first, "2027-01-01").ok).toBe(true);
});

it("R18-d blocks a backdated duplicate using an older collection", () => {
  const desk = deskWithFamily();
  expect(desk.distribute(first, "2026-01-01").ok).toBe(true);
  expect(desk.distribute(first, "2026-02-01").ok).toBe(true);
  expectRefusal(desk, first, "2026-01-20", duplicate, "RD-000003");
});

it("R18-e allows two distinct CNICs with the same family name to collect", () => {
  const desk = deskWithFamily();
  expect(register(desk, { cnic: second })).toMatchObject({ ok: true });
  expect(desk.distribute(first, today).ok).toBe(true);
  expect(desk.distribute(second, today).ok).toBe(true);
});


it("R18-h accepts the current Karachi date", () => {
  vi.setSystemTime(new Date("2026-12-12T19:30:00Z"));
  expect(deskWithFamily().distribute(first, today).ok).toBe(true);
});

it("R18-i rejects a future date", () => {
  expectRefusal(deskWithFamily(), first, "2026-12-14", "Distribution date cannot be in the future.");
});

it("R18-l reports the duplicate before the stock shortage", () => {
  const desk = deskWithFamily({}, small);
  expect(desk.distribute(first, today).ok).toBe(true);
  expectRefusal(desk, first, today, duplicate, "RD-000002");
});


it("R19-a issues Small for one member", () => {
  expect(deskWithFamily({ members: 1, income: 8000 }).distribute(first, today)).toMatchObject({ ok: true, package: small });
});

it("R19-b issues Small for four members", () => {
  expect(deskWithFamily({ members: 4 }).distribute(first, today)).toMatchObject({ ok: true, package: small });
});

it("R19-c issues Large for five members", () => {
  expect(deskWithFamily({ members: 5 }).distribute(first, today)).toMatchObject({ ok: true, package: large });
});

it("R19-d issues Large for twenty members", () => {
  expect(deskWithFamily({ members: 20 }).distribute(first, today)).toMatchObject({ ok: true, package: large });
});

it("R19-e refuses the whole package when oil is one litre short", () => {
  const desk = deskWithFamily({}, { ...small, oil: 1 });
  expectRefusal(desk, first, today, oilShort);
});

it("R19-f reports rice first when rice and daal are short", () => {
  const desk = deskWithFamily({ members: 5 }, { ...large, rice: 9, daal: 3 });
  expectRefusal(desk, first, today, "Not enough rice for the Large package. Required 10 kg, available 9 kg.");
});


it("R21-b keeps the next slip number available after refusal", () => {
  const desk = deskWithFamily({}, { flour: 20, rice: 10, sugar: 4, oil: 3, daal: 4 });
  expect(register(desk, { cnic: second })).toMatchObject({ ok: true });
  expect(desk.distribute(first, today)).toMatchObject({ ok: true, slip: "RD-000001" });
  expectRefusal(desk, second, today, oilShort, "RD-000002");
});

it("R21-c continues slip numbering after year rollover and desk reload", () => {
  vi.setSystemTime(new Date("2026-12-31T19:15:00Z"));
  const desk = deskWithFamily();
  expect(desk.distribute(first, "2026-12-31")).toMatchObject({ ok: true, slip: "RD-000001" });
  const restored = reload(desk);
  expect(restored.getData()).toEqual(desk.getData());
  expect(restored.distribute(first, "2027-01-01")).toMatchObject({ ok: true, slip: "RD-000002" });
  expect(restored.getData()).toMatchObject({
    distributions: [
      { slip: "RD-000001", cnic: first, date: "2026-12-31", area: "Lyari", quantities: small },
      { slip: "RD-000002", cnic: first, date: "2027-01-01", area: "Lyari", quantities: small },
    ],
  });
});

it("R21-d issues consecutive slip numbers for same-day distributions", () => {
  const desk = deskWithFamily();
  expect(register(desk, { cnic: second })).toMatchObject({ ok: true });
  expect(desk.distribute(first, today)).toMatchObject({ ok: true, slip: "RD-000001" });
  expect(desk.distribute(second, today)).toMatchObject({ ok: true, slip: "RD-000002" });
});

