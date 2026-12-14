import { todayInKarachi } from "@/lib/distribution-date";

export function currentReportMonth(): string {
  return todayInKarachi().slice(0, 7);
}

export function validateReportMonth(month: string): string | undefined {
  if (month.length !== 7 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month.startsWith("0000")) {
    return "Select a valid report month.";
  }
  if (month > currentReportMonth()) return "Future months are unavailable.";
}

