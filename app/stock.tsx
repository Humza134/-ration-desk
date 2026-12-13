"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ITEMS, type Item, type Result } from "@/lib/ration-desk";
import { PACKAGES, STOCK_ITEMS, isStockItem } from "@/lib/stock";
import type { StorageWriter } from "./families-storage";
import { loadStockView, submitStock } from "./stock-storage";

type StockFormValues = { item: string; quantity: string };

export function submitStockForm(storage: StorageWriter, values: StockFormValues): Result {
  const quantityText = values.quantity.trim();
  if (quantityText === "") {
    return { ok: false, error: "Quantity is required." };
  }
  if (!/^\d+$/.test(quantityText)) {
    return { ok: false, error: "Enter a positive whole number using digits only." };
  }
  const quantity = Number(quantityText);
  if (quantity === 0) {
    return { ok: false, error: "Quantity must be above zero." };
  }
  if (!Number.isSafeInteger(quantity)) {
    return { ok: false, error: "Quantity exceeds the supported integer range." };
  }
  return submitStock(storage, values.item, quantity);
}

export function StockForm({
  item,
  onItemChange,
  onAdd,
  disabled,
  feedback,
}: {
  item: Item;
  onItemChange?: (item: Item) => void;
  onAdd?: (values: StockFormValues) => void;
  disabled?: boolean;
  feedback?: ReactNode;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onAdd?.({
      item: String(form.get("item") ?? ""),
      quantity: String(form.get("quantity") ?? ""),
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>
        <label>
          Item{" "}
          <select name="item" defaultValue={item} onChange={(event) => {
            const selection = event.currentTarget.value;
            if (isStockItem(selection)) onItemChange?.(selection);
          }}>
            {ITEMS.map((choice) => (
              <option key={choice} value={choice}>{STOCK_ITEMS[choice].label}</option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          {`Quantity (${STOCK_ITEMS[item].unit})`}{" "}
          <input name="quantity" inputMode="numeric" />
        </label>
      </p>
      <button type="submit" disabled={disabled}>Add stock</button>
      {feedback}
    </form>
  );
}

type StockView = ReturnType<typeof loadStockView>;

export function StockTable({ balances, lowStockItems }: StockView) {
  return (
    <table>
      <caption>Current stock</caption>
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Balance</th>
          <th scope="col">Unit</th>
          <th scope="col">Warning</th>
        </tr>
      </thead>
      <tbody>
        {ITEMS.map((item) => {
          const { label, unit } = STOCK_ITEMS[item];
          const balance = balances[item];
          let warning = "";
          if (balance === 0) warning = "Out of stock";
          else if (lowStockItems.includes(item)) warning = "Low stock";

          return (
            <tr key={item}>
              <th scope="row">{label}</th>
              <td>{balance}</td>
              <td>{unit}</td>
              <td>{warning}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function PackageReference() {
  return (
    <table>
      <caption>Ration packages</caption>
      <thead>
        <tr>
          <th scope="col">Package</th>
          <th scope="col">Family members</th>
          {ITEMS.map((item) => {
            const { label, unit } = STOCK_ITEMS[item];
            return <th key={item} scope="col">{label} ({unit})</th>;
          })}
        </tr>
      </thead>
      <tbody>
        {PACKAGES.map(({ name, familySize, quantities }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{familySize}</td>
            {ITEMS.map((item) => <td key={item}>{quantities[item]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Stock() {
  const [item, setItem] = useState<Item>("flour");
  const [view, setView] = useState<StockView>();
  const [feedback, setFeedback] = useState<Result>();
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    try {
      setView(loadStockView(window.localStorage));
    } catch {
      setLoadError("Saved stock data could not be read.");
    }
  }, []);

  function addStock(values: StockFormValues) {
    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      setFeedback({ ok: false, error: "Stock could not be saved in this browser." });
      return;
    }

    const result = submitStockForm(storage, values);
    setFeedback(result);
    if (!result.ok) return;

    try {
      setView(loadStockView(storage));
    } catch {
      setView(undefined);
      setLoadError("Stock was saved, but the stock table could not be refreshed.");
    }
  }

  return (
    <section id="stock" aria-labelledby="stock-heading">
      <h2 id="stock-heading">Stock</h2>
      <StockForm
        item={item}
        onItemChange={setItem}
        onAdd={addStock}
        disabled={!view}
        feedback={feedback && (
          feedback.ok ? <p role="status">Stock added.</p> : <p role="alert">{feedback.error}</p>
        )}
      />
      {loadError && <p role="alert">{loadError}</p>}
      {view && <StockTable {...view} />}
      <PackageReference />
    </section>
  );
}
