import { familyListRows } from "@/lib/family-snapshot";
import { createRationDesk, type DeskData, type FamilyInput, type Result, type Status } from "@/lib/ration-desk";

const storageKey = "ration-desk-data";
type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "getItem" | "setItem">;

function loadSnapshot(storage: StorageReader): DeskData {
  const saved = storage.getItem(storageKey);
  return saved === null ? undefined : JSON.parse(saved);
}

export function loadFamilyRows(storage: StorageReader) {
  return familyListRows(loadSnapshot(storage));
}

export function submitFamily(
  storage: StorageWriter,
  input: FamilyInput,
): Result<{ status: Status }> {
  let desk;
  try {
    desk = createRationDesk(loadSnapshot(storage));
  } catch {
    return { ok: false, error: "Saved family data could not be read." };
  }

  const result = desk.registerFamily(input);
  if (!result.ok) return result;

  try {
    storage.setItem(storageKey, JSON.stringify(desk.getData()));
    return result;
  } catch {
    return { ok: false, error: "Registration could not be saved in this browser." };
  }
}
