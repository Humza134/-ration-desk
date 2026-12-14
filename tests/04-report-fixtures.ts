import { expect, vi } from "vitest";
import { createRationDesk, ITEMS, type FamilyInput } from "@/lib/ration-desk";
import { loadSnapshot } from "@/app/families-storage";
import { submitDistribution } from "@/app/distribution-storage";

export const small = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
export const zero = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
export const zeroAreas = { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 };

export function family(number: number, changes: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Example Family " + number,
    cnic: "42101-" + String(number).padStart(7, "0") + "-1",
    phone: "03000000123",
    area: "Lyari",
    members: 4,
    income: 16037,
    ...changes,
  };
}

export function stockedDesk(families: FamilyInput[]) {
  const desk = createRationDesk();
  for (const entry of families) expect(desk.registerFamily(entry).ok).toBe(true);
  for (const item of ITEMS) expect(desk.addStock(item, 100).ok).toBe(true);
  return desk;
}

export function memoryStorage(snapshot: unknown) {
  let saved = JSON.stringify(snapshot);
  return {
    getItem(key: string) {
      expect(key).toBe("ration-desk-data");
      return saved;
    },
    setItem: vi.fn((key: string, value: string) => {
      expect(key).toBe("ration-desk-data");
      saved = value;
    }),
    saved: () => saved,
  };
}

export function issue(storage: ReturnType<typeof memoryStorage>, entry: FamilyInput, date: string) {
  const result = submitDistribution(storage, entry.cnic, date);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error);
  return result.slip;
}

export function readDesk(storage: ReturnType<typeof memoryStorage>) {
  return createRationDesk(loadSnapshot(storage));
}

