"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AREAS, type FamilyInput, type Result, type Status } from "@/lib/ration-desk";
import { loadFamilyRows, submitFamily } from "./families-storage";

type FormValues = Record<keyof FamilyInput, string>;
type RegistrationResult = Result<{ status: Status }>;

function readNumber(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

export function submitFamilyForm(
  storage: Pick<Storage, "getItem" | "setItem">,
  values: FormValues,
): RegistrationResult {
  const result = submitFamily(storage, {
    ...values,
    members: readNumber(values.members),
    income: readNumber(values.income),
  });
  if (!result.ok && values.income.trim() === "" &&
      result.error === "Monthly family income must be a whole number of rupees.") {
    return { ok: false, error: "Monthly family income is required." };
  }
  return result;
}

const statusLabels: Record<Status, string> = {
  eligible: "Eligible",
  review: "Review",
  not_eligible: "Not eligible",
};

export function FamilyFeedback({ result }: { result: RegistrationResult }) {
  if (!result.ok) return <p role="alert">{result.error}</p>;
  return (
    <div role="status">
      <p>Family registered. <strong>{statusLabels[result.status]}</strong></p>
      {result.status === "review" && <p>A supervisor must check this case before the family receives ration.</p>}
    </div>
  );
}

type FamilyRows = ReturnType<typeof loadFamilyRows>;

export function FamilyList({ families }: { families: FamilyRows }) {
  return (
    <section aria-labelledby="family-list-heading">
      <h2 id="family-list-heading">Registered families</h2>
      {families.length === 0 ? (
        <p>No families registered.</p>
      ) : (
        <table>
          <thead>
            <tr><th scope="col">Head of family</th><th scope="col">CNIC</th><th scope="col">Status</th></tr>
          </thead>
          <tbody>
            {families.map((family, index) => (
              <tr key={index}>
                <td>{family.name}</td><td>{family.cnic}</td><td>{statusLabels[family.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}


export default function Families() {
  const [result, setResult] = useState<RegistrationResult>();
  const [families, setFamilies] = useState<FamilyRows>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    try {
      setFamilies(loadFamilyRows(window.localStorage));
      setLoaded(true);
    } catch {
      setLoadError("Saved family data could not be read.");
    }
  }, []);

  function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const outcome = submitFamilyForm(window.localStorage, {
      name: String(data.get("name") ?? ""),
      cnic: String(data.get("cnic") ?? ""),
      phone: String(data.get("phone") ?? ""),
      area: String(data.get("area") ?? ""),
      members: String(data.get("members") ?? ""),
      income: String(data.get("income") ?? ""),
    });
    setResult(outcome);
    if (outcome.ok) {
      form.reset();
      try {
        setFamilies(loadFamilyRows(window.localStorage));
      } catch {
        setLoadError("Registration was saved, but the family list could not be refreshed.");
        setLoaded(false);
      }
    }
  }

  return (
    <>
      <h2>Register a family</h2>
      <form onSubmit={register}>
        <p><label>Head-of-family name <input name="name" /></label></p>
        <p><label>CNIC <input name="cnic" type="password" autoComplete="off" /></label></p>
        <p><label>Phone <input name="phone" type="tel" /></label></p>
        <p>
          <label>Area{" "}
            <select name="area" defaultValue="">
              <option value="">Select an area</option>
              {AREAS.map((area) => <option key={area}>{area}</option>)}
            </select>
          </label>
        </p>
        <p><label>Family members <input name="members" inputMode="numeric" /></label></p>
        <p><label>Monthly family income (Rs) <input name="income" inputMode="numeric" /></label></p>
        <button type="submit" disabled={!loaded}>Register family</button>
      </form>
      {result && <FamilyFeedback result={result} />}
      {loadError && <p role="alert">{loadError}</p>}
      {loaded && <FamilyList families={families} />}
    </>
  );
}
