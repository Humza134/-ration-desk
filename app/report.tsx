"use client";

import { useEffect, useState } from "react";
import { AREAS, ITEMS } from "@/lib/ration-desk";
import { STOCK_ITEMS } from "@/lib/stock";
import { currentReportMonth } from "./report-month";
import { loadReportView, type ReportSelection } from "./report-storage";

import { downloadReport } from "./report-csv";

export { downloadReport };
export { loadReportView as readReportSelection } from "./report-storage";

export function ReportView({
  selection,
  onMonthChange,
  onDownload,
}: {
  selection: ReportSelection;
  onMonthChange?: (month: string) => void;
  onDownload?: () => void;
}) {
  const { month, error, report } = selection;
  return (
    <section id="monthly-report" aria-labelledby="monthly-report-heading">
      <h2 id="monthly-report-heading">Monthly Report</h2>
      <p>
        <label htmlFor="report-month">Report month</label>{" "}
        <input
          id="report-month"
          type="month"
          value={month}
          max={month ? currentReportMonth() : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "report-error" : undefined}
          onChange={(event) => onMonthChange?.(event.target.value)}
        />
      </p>
      {error && <p id="report-error" role="alert">{error}</p>}
      <button type="button" disabled={!report || Boolean(error)} onClick={onDownload}>Download CSV</button>
      {report && (
        <>
          <h3>Report for {month}</h3>
          <p>Families served: {report.familiesServed}</p>
          <table>
            <caption>Families served by area</caption>
            <thead><tr><th scope="col">Area</th><th scope="col">Families served</th></tr></thead>
            <tbody>
              {AREAS.map((area) => (
                <tr key={area}><th scope="row">{area}</th><td>{report.byArea[area]}</td></tr>
              ))}
            </tbody>
          </table>
          <table>
            <caption>Stock consumed</caption>
            <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th></tr></thead>
            <tbody>
              {ITEMS.map((item) => (
                <tr key={item}>
                  <th scope="row">{STOCK_ITEMS[item].label}</th>
                  <td>{report.stockUsed[item]} {STOCK_ITEMS[item].unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Currently eligible families with no recorded collection in {month}</h3>
          <p>Historical reports may include families registered after the selected month because registration dates and eligibility history are unavailable.</p>
          {report.unservedFamilies.length ? (
            <ul>
              {report.unservedFamilies.map(({ name, cnic }, index) => (
                <li key={index}>{name} ({cnic})</li>
              ))}
            </ul>
          ) : (
            <p>No currently eligible families are listed as unserved.</p>
          )}
        </>
      )}
    </section>
  );
}

export default function Report({ revision = 0 }: { revision?: number }) {
  const [month, setMonth] = useState<string>();
  const [selection, setSelection] = useState<ReportSelection>({ month: "" });

  useEffect(() => {
    const selectedMonth = month ?? currentReportMonth();
    try {
      setSelection(loadReportView(window.localStorage, selectedMonth));
    } catch {
      setSelection({ month: selectedMonth, error: "Saved ration desk data could not be read." });
    }
  }, [month, revision]);

  function changeMonth(value: string) {
    if (value === selection.month) return;
    setSelection({ month: value });
    setMonth(value);
  }

  return (
    <ReportView
      selection={selection}
      onMonthChange={changeMonth}
      onDownload={() => downloadReport(selection)}
    />
  );
}

