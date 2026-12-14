"use client";

import { useState, type FormEvent } from "react";
import { todayInKarachi } from "@/lib/distribution-date";
import { ITEMS, type Result } from "@/lib/ration-desk";
import { STOCK_ITEMS } from "@/lib/stock";
import {
  distributionSaveError,
  submitDistribution,
  type DistributionSlipDetails,
} from "./distribution-storage";
import type { StorageWriter } from "./families-storage";

export function submitDistributionForm(storage: StorageWriter, values: { cnic: string; date: string }) {
  return submitDistribution(storage, values.cnic, values.date);
}

export function DistributionSlip({ slip }: { slip: DistributionSlipDetails }) {
  return (
    <section role="status" aria-labelledby="distribution-slip-heading">
      <h3 id="distribution-slip-heading">Ration slip {slip.slip}</h3>
      <dl>
        <dt>Distribution date</dt><dd>{slip.date}</dd>
        <dt>Head of family</dt><dd>{slip.name}</dd>
        <dt>Area</dt><dd>{slip.area}</dd>
        <dt>CNIC</dt><dd>{slip.cnic}</dd>
        <dt>Package</dt><dd>{slip.packageName}</dd>
      </dl>
      <ul>
        {ITEMS.map((item) => (
          <li key={item}>{STOCK_ITEMS[item].label} {slip.quantities[item]} {STOCK_ITEMS[item].unit}</li>
        ))}
      </ul>
    </section>
  );
}

export function DistributionForm({ onSaved }: { onSaved?: () => void } = {}) {
  const [result, setResult] = useState<Result<{ slip: DistributionSlipDetails }>>();

  function distribute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      setResult({ ok: false, error: distributionSaveError });
      return;
    }

    const data = new FormData(form);
    const outcome = submitDistributionForm(storage, {
      cnic: String(data.get("cnic") ?? ""),
      date: String(data.get("date") ?? ""),
    });
    setResult(outcome);
    if (outcome.ok) onSaved?.();
  }

  return (
    <>
      <form onSubmit={distribute}>
        <p><label>CNIC <input name="cnic" type="password" autoComplete="off" /></label></p>
        <p><label>Distribution date <input name="date" type="date" defaultValue={todayInKarachi()} /></label></p>
        <button type="submit">Distribute ration</button>
      </form>
      {result && (
        result.ok ? <DistributionSlip slip={result.slip} /> : <p role="alert">{result.error}</p>
      )}
    </>
  );
}
