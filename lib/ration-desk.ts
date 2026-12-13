/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

import { maskFamilyCnic, readFamilies } from "./family-snapshot";
import { ITEMS, isStockItem, readStock, STOCK_ITEMS, type Item } from "./stock";

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export { ITEMS, type Item };

export type Area = (typeof AREAS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  return maskFamilyCnic(cnic);
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const families = new Map(readFamilies(saved).map((family) => [family.cnic, family]));
  const stock = readStock(saved);

  function notBuiltYet(): never {
    throw new Error("Not built yet");
  }

  return {
    registerFamily(input) {
      const name = input.name.trim();
      const cnic = input.cnic.trim();
      const phone = input.phone.trim();

      if (name === "") {
        return { ok: false, error: "Head-of-family name is required." };
      }
      if (!/^\d{5}-\d{7}-\d$/.test(cnic)) {
        return {
          ok: false,
          error: "CNIC must have 5 digits, a dash, a middle group of 7 digits, a dash, and 1 digit.",
        };
      }
      if (!/^\d{11}$/.test(phone)) {
        return { ok: false, error: "Phone number must have 11 digits." };
      }
      if (!phone.startsWith("03")) {
        return { ok: false, error: "Phone number must start with 03." };
      }
      if (!AREAS.some((area) => area === input.area)) {
        return { ok: false, error: "Select one of the supported areas." };
      }
      if (!Number.isInteger(input.members)) {
        return { ok: false, error: "Family member count must be a whole number." };
      }
      if (input.members < 1 || input.members > 20) {
        return { ok: false, error: "Family member count must be from 1 through 20." };
      }
      if (!Number.isInteger(input.income)) {
        return { ok: false, error: "Monthly family income must be a whole number of rupees." };
      }
      if (input.income < 0) {
        return { ok: false, error: "Monthly family income cannot be negative." };
      }
      if (families.has(cnic)) {
        return { ok: false, error: "This CNIC is already registered." };
      }

      const incomePerPerson = input.income / input.members;
      const status: Status = incomePerPerson <= 8_000
        ? "eligible"
        : incomePerPerson <= 12_000
          ? "review"
          : "not_eligible";
      families.set(cnic, { ...input, name, cnic, phone, status });
      return { ok: true, status };
    },
    getFamily(cnic) {
      const family = families.get(cnic);
      return family && { ...family };
    },
    addStock(item, quantity) {
      if (!isStockItem(item)) {
        return { ok: false, error: "Select one of the supported stock items." };
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return { ok: false, error: "Quantity must be a positive whole number." };
      }
      if (!Number.isSafeInteger(quantity)) {
        return { ok: false, error: "Quantity exceeds the supported integer range." };
      }

      const balance = stock[item] + quantity;
      if (!Number.isSafeInteger(balance)) {
        return { ok: false, error: "The resulting stock balance exceeds the supported integer range." };
      }
      stock[item] = balance;
      return { ok: true };
    },
    getStock() {
      return { ...stock };
    },
    getLowStockItems() {
      return ITEMS.filter((item) => stock[item] > 0 && stock[item] < STOCK_ITEMS[item].threshold);
    },
    distribute: notBuiltYet,
    getMonthlyReport: notBuiltYet,
    getData() {
      return {
        families: Array.from(families.values(), (family) => ({ ...family })),
        stock: { ...stock },
      };
    },
  };
}
