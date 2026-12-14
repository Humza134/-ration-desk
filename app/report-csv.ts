import { AREAS, ITEMS } from "@/lib/ration-desk";
import { STOCK_ITEMS } from "@/lib/stock";
import { validateReportMonth } from "./report-month";
import type { ReportData, ReportSelection } from "./report-storage";

const headers = ["Month", "Row type", "Area", "Item", "Unit", "Value", "Head of family", "Masked CNIC"];

function csvCell(value: string | number): string {
  const cell = String(value);
  return /[",\r\n]/.test(cell) ? '"' + cell.replaceAll('"', '""') + '"' : cell;
}

function literalName(name: string): string {
  // Ignore leading whitespace and invisible characters when looking for formula triggers.
  return /^[\p{White_Space}\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(name) ? "'" + name : name;
}

export function buildReportCsv(month: string, report: ReportData) {
  const rows: (string | number)[][] = [
    headers,
    [month, "Total", "", "", "", report.familiesServed, "", ""],
    ...AREAS.map((area) => [month, "Area", area, "", "", report.byArea[area], "", ""]),
    ...ITEMS.map((item) => [
      month, "Stock", "", STOCK_ITEMS[item].label, STOCK_ITEMS[item].unit, report.stockUsed[item], "", "",
    ]),
    ...report.unservedFamilies.map(({ name, cnic }) => [
      month, "Unserved family", "", "", "", "", literalName(name), cnic,
    ]),
  ];
  return {
    filename: "ration-desk-report-" + month + ".csv",
    text: rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n",
  };
}


export function downloadReport({ month, report, error }: ReportSelection): void {
  if (!report || error || validateReportMonth(month)) return;

  const { filename, text } = buildReportCsv(month, report);
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
