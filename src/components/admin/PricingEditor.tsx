"use client";

import { useState } from "react";
import type { PricingConfig } from "@/generated/prisma/client";

const MODE_LABELS: Record<string, string> = {
  SINGLE_PATENT: "Single patent",
  COMPARISON: "Comparison (base — subject + 1 reference)",
  PATENT_VS_PRODUCT: "Patent vs. product",
};

export function PricingEditor({ pricing }: { pricing: PricingConfig[] }) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(pricing.map((p) => [p.mode, (p.priceUsdCents / 100).toFixed(2)])),
  );
  const [perAdditional, setPerAdditional] = useState<string>(
    (() => {
      const comparison = pricing.find((p) => p.mode === "COMPARISON");
      return comparison?.perAdditionalReferenceUsdCents != null
        ? (comparison.perAdditionalReferenceUsdCents / 100).toFixed(2)
        : "6.00";
    })(),
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [savedMode, setSavedMode] = useState<string | null>(null);

  async function save(mode: string) {
    setSaving(mode);
    setSavedMode(null);
    const priceUsdCents = Math.round(Number(values[mode]) * 100);
    const body: Record<string, unknown> = { mode, priceUsdCents };
    if (mode === "COMPARISON") {
      body.perAdditionalReferenceUsdCents = Math.round(Number(perAdditional) * 100);
    }
    await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(null);
    setSavedMode(mode);
  }

  const modes = ["SINGLE_PATENT", "COMPARISON", "PATENT_VS_PRODUCT"];

  return (
    <div className="flex flex-col gap-3 rounded-md border border-black/10 p-4 dark:border-white/10">
      <p className="text-xs font-medium text-black/50 uppercase dark:text-white/50">Per-mode pricing</p>
      <div className="flex flex-wrap gap-4">
        {modes.map((mode) => (
          <div key={mode} className="flex flex-col gap-1">
            <label className="text-xs text-black/60 dark:text-white/60">{MODE_LABELS[mode]}</label>
            <div className="flex items-center gap-2">
              <span className="text-sm">$</span>
              <input
                type="number"
                step="0.01"
                value={values[mode] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [mode]: e.target.value }))}
                className="w-24 rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-white/5"
              />
              {mode === "COMPARISON" && (
                <>
                  <span className="text-xs text-black/50 dark:text-white/50">+ $</span>
                  <input
                    type="number"
                    step="0.01"
                    value={perAdditional}
                    onChange={(e) => setPerAdditional(e.target.value)}
                    className="w-20 rounded-md border border-black/15 bg-white px-2 py-1 text-sm dark:border-white/15 dark:bg-white/5"
                    title="Per additional reference beyond the first"
                  />
                  <span className="text-xs text-black/50 dark:text-white/50">/ extra ref</span>
                </>
              )}
              <button
                type="button"
                onClick={() => save(mode)}
                disabled={saving === mode}
                className="rounded-md border border-black/15 px-2 py-1 text-xs font-medium hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/10"
              >
                {saving === mode ? "Saving…" : savedMode === mode ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
