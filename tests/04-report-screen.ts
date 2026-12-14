import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, vi } from "vitest";
import type { StorageReader } from "@/app/families-storage";
import type { MonthlyReport } from "@/lib/ration-desk";

type ReportData = Pick<MonthlyReport, "familiesServed" | "byArea" | "stockUsed"> & {
  unservedFamilies: Array<{ name: string; cnic: string }>;
};
type Selection = { month: string; error?: string; report?: ReportData };

type ReportScreen = {
  ReportView: ComponentType<{ selection: Selection }>;
  readReportSelection(storage: StorageReader, month?: string): Selection;
  downloadReport(selection: Selection): void;
};

// Defer lookup as the Distribution Day tests do, so missing UI fails by criterion.
const screens = import.meta.glob<ReportScreen>("../app/report.tsx", { eager: true });

function screen() {
  const module = screens["../app/report.tsx"];
  expect(module, "Monthly Report screen and selection handler are not implemented").toBeDefined();
  return module!;
}

export function selectReport(storage: StorageReader, month?: string) {
  return screen().readReportSelection(storage, month);
}

export function markup(selection: Selection) {
  return renderToStaticMarkup(createElement(screen().ReportView, { selection }));
}

export function expectDownloadEnabled(selection: Selection, enabled: boolean) {
  const button = markup(selection).match(/<button\b[^>]*>[^<]*download[^<]*<\/button>/i);
  expect(button, "Expected a labelled CSV download button").not.toBeNull();
  expect(/\sdisabled(?:[=\s>])/.test(button![0])).toBe(!enabled);
}

export function captureDownload(selection: Selection) {
  const feature = screen();
  const blobs: Blob[] = [];
  const link = {
    href: "",
    download: "",
    click: vi.fn(),
    remove: vi.fn(),
  };
  const create = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    if (!(blob instanceof Blob)) throw new Error("Expected the report download to use a Blob");
    blobs.push(blob);
    return "blob:test-report";
  });
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.stubGlobal("document", {
    createElement(tag: string) {
      expect(tag).toBe("a");
      return link;
    },
    body: { appendChild: vi.fn() },
  });

  try {
    feature.downloadReport(selection);
    expect(link.click).toHaveBeenCalledTimes(blobs.length);
    if (blobs.length === 0) return undefined;
    expect(blobs).toHaveLength(1);
    expect(link.href).toBe("blob:test-report");
    expect(blobs[0].type.toLowerCase()).toMatch(/^text\/csv(?:;.*utf-8)?$/);
    return { filename: link.download, blob: blobs[0] };
  } finally {
    create.mockRestore();
    revoke.mockRestore();
    vi.unstubAllGlobals();
  }
}

