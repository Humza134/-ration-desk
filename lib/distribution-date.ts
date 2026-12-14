const karachiCalendar = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Karachi",
  calendar: "gregory",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInKarachi(): string {
  const parts = karachiCalendar.formatToParts(new Date());
  const year = parts.find(({ type }) => type === "year")!.value;
  const month = parts.find(({ type }) => type === "month")!.value;
  const day = parts.find(({ type }) => type === "day")!.value;
  return [year.padStart(4, "0"), month, day].join("-");
}

export function distributionDateError(date: string): string | undefined {
  if (!date.trim()) return "Enter a distribution date.";
  if (date.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) {
    return "Enter a valid distribution date.";
  }

  const parsed = new Date(date);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return "Enter a valid distribution date.";
  }
  if (date > todayInKarachi()) return "Distribution date cannot be in the future.";
}
