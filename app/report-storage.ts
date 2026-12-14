import { createRationDesk, maskCnic, type MonthlyReport } from "@/lib/ration-desk";
import { loadSnapshot, type StorageReader } from "./families-storage";
import { currentReportMonth, validateReportMonth } from "./report-month";

export type ReportData = Omit<MonthlyReport, "notServed"> & {
  unservedFamilies: { name: string; cnic: string }[];
};

export type ReportSelection = {
  month: string;
  error?: string;
  report?: ReportData;
};

export function loadReportView(storage: StorageReader, month = currentReportMonth()): ReportSelection {
  const error = validateReportMonth(month);
  if (error) return { month, error };

  try {
    const desk = createRationDesk(loadSnapshot(storage));
    const { notServed, ...totals } = desk.getMonthlyReport(month);
    const unservedFamilies = notServed.map((cnic) => ({
      name: desk.getFamily(cnic)!.name,
      cnic: maskCnic(cnic),
    }));
    return { month, report: { ...totals, unservedFamilies } };
  } catch {
    return { month, error: "Saved ration desk data could not be read." };
  }
}

