import type { Result } from "./ration-desk";

export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;
export type Item = (typeof ITEMS)[number];
export type Stock = Record<Item, number>;

export const STOCK_ITEMS = {
  flour: { label: "Flour", unit: "kg", threshold: 10 },
  rice: { label: "Rice", unit: "kg", threshold: 5 },
  sugar: { label: "Sugar", unit: "kg", threshold: 2 },
  oil: { label: "Oil", unit: "litres", threshold: 2 },
  daal: { label: "Daal", unit: "kg", threshold: 2 },
} as const;

export function isStockItem(item: string): item is Item {
  return ITEMS.some((supported) => supported === item);
}

export function readStock(saved: unknown): Stock {
  const stock: Stock = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
  if (typeof saved !== "object" || saved === null || !("stock" in saved)) {
    return stock;
  }

  const balances = saved.stock;
  if (typeof balances !== "object" || balances === null) {
    throw new Error("Saved stock data could not be read.");
  }

  for (const item of ITEMS) {
    const balance: unknown = (balances as Partial<Stock>)[item];
    if (typeof balance !== "number" || !Number.isSafeInteger(balance) || balance < 0) {
      throw new Error("Saved stock data could not be read.");
    }
    stock[item] = balance;
  }
  return stock;
}

const LARGE_PACKAGE_MIN_MEMBERS = 5;

export const PACKAGES = [
  {
    name: "Small",
    familySize: `1–${LARGE_PACKAGE_MIN_MEMBERS - 1}`,
    quantities: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
  },
  {
    name: "Large",
    familySize: `${LARGE_PACKAGE_MIN_MEMBERS} or more`,
    quantities: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
  },
] as const;

export function packageForMembers(members: number) {
  return members < LARGE_PACKAGE_MIN_MEMBERS ? PACKAGES[0] : PACKAGES[1];
}

export function reduceStock(balances: Stock, requested: Partial<Stock>): Result<{ stock: Stock }> {
  const stock = { ...balances };
  for (const item of ITEMS) {
    const quantity = requested[item] ?? 0;
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      return { ok: false, error: "Stock reduction must be a nonnegative whole number." };
    }
    if (quantity > balances[item]) {
      return { ok: false, error: `Not enough ${item} in stock.` };
    }
    stock[item] -= quantity;
  }
  return { ok: true, stock };
}
