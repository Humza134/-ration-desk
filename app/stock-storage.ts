import { createRationDesk } from "@/lib/ration-desk";
import { loadSnapshot, saveDeskChange, type StorageReader, type StorageWriter } from "./families-storage";

export function loadStockView(storage: StorageReader) {
  const desk = createRationDesk(loadSnapshot(storage));
  return { balances: desk.getStock(), lowStockItems: desk.getLowStockItems() };
}

export function submitStock(storage: StorageWriter, item: string, quantity: number) {
  return saveDeskChange(storage, (desk) => desk.addStock(item, quantity), {
    readError: "Saved stock data could not be read.",
    writeError: "Stock could not be saved in this browser.",
  });
}
