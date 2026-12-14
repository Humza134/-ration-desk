"use client";

import { useState } from "react";
import { DistributionForm } from "./distribution";
import Families from "./families";
import Stock from "./stock";

export default function Home() {
  const [stockRevision, setStockRevision] = useState(0);
  return (
    <main>
      <h1>Ration Desk</h1>
      <nav aria-label="Ration Desk">
        <a href="#families">Families</a>{" · "}<a href="/stock">Stock</a>{" · "}
        <a href="#distribution">Distribution Day</a>
      </nav>
      <section id="families" aria-label="Families">
        <Families />
      </section>
      <section id="distribution" aria-labelledby="distribution-heading">
        <h2 id="distribution-heading">Distribution Day</h2>
        <DistributionForm onSaved={() => setStockRevision((revision) => revision + 1)} />
      </section>
      <Stock key={stockRevision} />
    </main>
  );
}
