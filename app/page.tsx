"use client";

import { useState } from "react";
import { DistributionForm } from "./distribution";
import Families from "./families";
import Report from "./report";
import Stock from "./stock";

export default function Home() {
  const [stockRevision, setStockRevision] = useState(0);
  const [reportRevision, setReportRevision] = useState(0);

  function refreshReport() {
    setReportRevision((revision) => revision + 1);
  }

  function distributionSaved() {
    setStockRevision((revision) => revision + 1);
    refreshReport();
  }

  return (
    <main>
      <h1>Ration Desk</h1>
      <nav aria-label="Ration Desk">
        <a href="#families">Families</a>{" · "}<a href="/stock">Stock</a>{" · "}
        <a href="#distribution">Distribution Day</a>{" · "}
        <a href="#monthly-report" onClick={refreshReport}>Monthly Report</a>
      </nav>
      <section id="families" aria-label="Families" onSubmit={refreshReport}>
        <Families />
      </section>
      <section id="distribution" aria-labelledby="distribution-heading">
        <h2 id="distribution-heading">Distribution Day</h2>
        <DistributionForm onSaved={distributionSaved} />
      </section>
      <Stock key={stockRevision} />
      <Report revision={reportRevision} />
    </main>
  );
}
