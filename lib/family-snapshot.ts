import type { DeskData, Family } from "./ration-desk";

export function readFamilies(saved: DeskData): Family[] {
  if (saved === undefined) return [];
  if (typeof saved !== "object" || saved === null ||
      !("families" in saved) || !Array.isArray(saved.families)) {
    throw new Error("Saved family data could not be read.");
  }

  return saved.families.map((family: Family) => ({ ...family }));
}

export function maskFamilyCnic(cnic: string): string {
  const match = /^(\d{5})-\d{7}-(\d)$/.exec(cnic);
  return match ? `${match[1]}-*******-${match[2]}` : "*******";
}

export function familyListRows(saved: DeskData) {
  return readFamilies(saved).map(({ name, cnic, status }) => ({
    name,
    cnic: maskFamilyCnic(cnic),
    status,
  }));
}
