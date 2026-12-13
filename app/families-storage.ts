import { familyListRows } from "@/lib/family-snapshot";
import { createRationDesk, type DeskData, type Fail, type FamilyInput, type RationDesk, type Result, type Status } from "@/lib/ration-desk";

const storageKey = "ration-desk-data";
export type StorageReader = Pick<Storage, "getItem">;
export type StorageWriter = Pick<Storage, "getItem" | "setItem">;

export function loadSnapshot(storage: StorageReader): DeskData {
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
  return saveDeskChange(storage, (desk) => desk.registerFamily(input), {
    readError: "Saved family data could not be read.",
    writeError: "Registration could not be saved in this browser.",
  });
}

export function saveDeskChange<T extends Result>(
  storage: StorageWriter,
  change: (desk: RationDesk) => T,
  messages: { readError: string; writeError: string },
): T | Fail {
  let desk;
  try {
    desk = createRationDesk(loadSnapshot(storage));
  } catch {
    return { ok: false, error: messages.readError };
  }

  const result = change(desk);
  if (!result.ok) return result;

  try {
    storage.setItem(storageKey, JSON.stringify(desk.getData()));
    return result;
  } catch {
    return { ok: false, error: messages.writeError };
  }
}
