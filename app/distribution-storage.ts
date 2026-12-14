import { maskCnic, type Result } from "@/lib/ration-desk";
import { packageForMembers, type Stock } from "@/lib/stock";
import { saveDeskChange, type StorageWriter } from "./families-storage";

export const distributionSaveError =
  "Distribution could not be saved. No ration was recorded and stock was unchanged.";

export type DistributionSlipDetails = {
  slip: string;
  date: string;
  name: string;
  area: string;
  cnic: string;
  packageName: "Small" | "Large";
  quantities: Stock;
};

export function submitDistribution(
  storage: StorageWriter,
  cnic: string,
  date: string,
): Result<{ slip: DistributionSlipDetails }> {
  return saveDeskChange(storage, (desk) => {
    const result = desk.distribute(cnic, date);
    if (!result.ok) return result;

    // A successful distribution has already checked that the family exists.
    const family = desk.getFamily(cnic.trim())!;
    return {
      ok: true,
      slip: {
        slip: result.slip,
        date,
        name: family.name,
        area: family.area,
        cnic: maskCnic(family.cnic),
        packageName: packageForMembers(family.members).name,
        quantities: result.package,
      },
    };
  }, {
    readError: "Saved ration desk data could not be read.",
    writeError: distributionSaveError,
  });
}
