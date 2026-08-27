"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { PatentEntryFields, emptyPatentEntry, type PatentEntryValue } from "./PatentEntryFields";
import { BriefingView } from "./BriefingView";
import { ExportButtons } from "./ExportButtons";
import type { AnalysisResult } from "@/lib/ai/schema";
import type { PatentHorizonEnrichment } from "@/lib/enrichment/patentHorizonLookup";

type Mode = "SINGLE_PATENT" | "COMPARISON" | "PATENT_VS_PRODUCT";

const MODE_LABELS: Record<Mode, string> = {
  SINGLE_PATENT: "Explain a single patent",
  COMPARISON: "Compare against references",
  PATENT_VS_PRODUCT: "Compare a patent to a product",
};

const MAX_REFERENCES = 10;

function toPayloadEntry(entry: PatentEntryValue) {
  return {
    patentNumber: entry.patentNumber.trim() || undefined,
    pastedTitle: entry.pastedTitle.trim() || undefined,
    pastedClaimsText: entry.pastedClaimsText.trim() || undefined,
    pastedDescriptionText: entry.pastedDescriptionText.trim() || undefined,
  };
}

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

interface Prices {
  SINGLE_PATENT: number;
  COMPARISON: number;
  COMPARISON_BASE: number | null;
  COMPARISON_PER_ADDITIONAL: number | null;
  PATENT_VS_PRODUCT: number;
}

export function AnalyzeForm() {
  const [mode, setMode] = useState<Mode>("SINGLE_PATENT");

  // SINGLE_PATENT / PATENT_VS_PRODUCT: one patent.
  const [patent, setPatent] = useState<PatentEntryValue>(emptyPatentEntry());
  const [accusedProductDescription, setAccusedProductDescription] = useState("");

  // COMPARISON: subject + N references, plus a bulk-paste convenience for
  // adding several reference numbers at once ("batch").
  const [subject, setSubject] = useState<PatentEntryValue>(emptyPatentEntry());
  const [references, setReferences] = useState<PatentEntryValue[]>([emptyPatentEntry()]);
  const [bulkText, setBulkText] = useState("");
  const [bulkNote, setBulkNote] = useState<string | null>(null);

  const [prices, setPrices] = useState<Prices | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insufficientBalance, setInsufficientBalance] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const [regulatoryEnrichment, setRegulatoryEnrichment] = useState<Record<string, PatentHorizonEnrichment> | null>(
    null,
  );

  const referenceCount = mode === "COMPARISON" ? references.length : 1;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/pricing?referenceCount=${referenceCount}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setPrices(data))
      .catch(() => {});
    return () => controller.abort();
  }, [referenceCount]);

  function switchMode(next: Mode) {
    setMode(next);
    setResult(null);
    setError(null);
    setInsufficientBalance(false);
  }

  function updateReference(index: number, value: PatentEntryValue) {
    setReferences((prev) => prev.map((r, i) => (i === index ? value : r)));
  }

  function addBulkReferences() {
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setReferences((prev) => {
      const nonEmptyExisting = prev.filter((r) => r.patentNumber.trim() || r.pastedClaimsText.trim());
      const combined = [...nonEmptyExisting, ...lines.map((n) => ({ ...emptyPatentEntry(), patentNumber: n }))];
      if (combined.length > MAX_REFERENCES) {
        setBulkNote(`Added ${MAX_REFERENCES - nonEmptyExisting.length} of ${lines.length} — capped at ${MAX_REFERENCES} references per run.`);
        return combined.slice(0, MAX_REFERENCES);
      }
      setBulkNote(`Added ${lines.length} reference${lines.length === 1 ? "" : "s"}.`);
      return combined;
    });
    setBulkText("");
  }

  const currentPrice =
    prices &&
    (mode === "COMPARISON"
      ? prices.COMPARISON
      : mode === "SINGLE_PATENT"
        ? prices.SINGLE_PATENT
        : prices.PATENT_VS_PRODUCT);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInsufficientBalance(false);
    setResult(null);
    setResultId(null);
    setRegulatoryEnrichment(null);

    const body =
      mode === "SINGLE_PATENT"
        ? { mode, patents: [toPayloadEntry(patent)] }
        : mode === "PATENT_VS_PRODUCT"
          ? { mode, patents: [toPayloadEntry(patent)], accusedProductDescription }
          : { mode, subject: toPayloadEntry(subject), references: references.map(toPayloadEntry) };

    try {
      const res = await fetch("/api/analyses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) setInsufficientBalance(true);
        setError(data.error ?? "Something went wrong.");
        return;
      }

      setResult(data.analysis.result);
      setResultId(data.analysis.id);
      setRegulatoryEnrichment(data.analysis.regulatoryEnrichment);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex gap-2 rounded-md border border-black/10 p-1 dark:border-white/10">
        {(Object.keys(MODE_LABELS) as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={clsx(
              "flex-1 rounded px-3 py-2 text-sm font-medium transition-colors",
              mode === m
                ? "bg-brand-600 text-white"
                : "text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/10",
            )}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {mode !== "COMPARISON" && (
          <PatentEntryFields index={0} value={patent} onChange={setPatent} />
        )}

        {mode === "COMPARISON" && (
          <>
            <PatentEntryFields index={0} label="Subject patent" value={subject} onChange={setSubject} />

            <div className="flex flex-col gap-3">
              <p className="text-xs font-medium text-black/50 uppercase dark:text-white/50">
                References ({references.length}/{MAX_REFERENCES})
              </p>
              {references.map((r, i) => (
                <PatentEntryFields
                  key={i}
                  index={i}
                  label={`Reference ${i + 1}`}
                  value={r}
                  onChange={(v) => updateReference(i, v)}
                  onRemove={
                    references.length > 1 ? () => setReferences((prev) => prev.filter((_, j) => j !== i)) : undefined
                  }
                />
              ))}
              {references.length < MAX_REFERENCES && (
                <button
                  type="button"
                  onClick={() => setReferences((prev) => [...prev, emptyPatentEntry()])}
                  className="self-start text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  + Add another reference
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-dashed border-black/15 p-4 dark:border-white/15">
              <p className="text-xs font-medium text-black/60 dark:text-white/60">
                Batch add references — paste patent numbers, one per line
              </p>
              <textarea
                rows={3}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"US1234567\nUS7654321\n6,285,999"}
                className="rounded-md border border-black/15 bg-white px-3 py-1.5 font-mono text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 focus:outline-none dark:border-white/15 dark:bg-white/5"
              />
              <button
                type="button"
                onClick={addBulkReferences}
                disabled={!bulkText.trim()}
                className="self-start rounded-md border border-black/15 px-3 py-1 text-xs font-medium hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/10"
              >
                Add to references
              </button>
              {bulkNote && <p className="text-xs text-black/50 dark:text-white/50">{bulkNote}</p>}
            </div>
          </>
        )}

        {mode === "PATENT_VS_PRODUCT" && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-black/60 dark:text-white/60">
              Accused product / process description
            </label>
            <textarea
              rows={6}
              required
              value={accusedProductDescription}
              onChange={(e) => setAccusedProductDescription(e.target.value)}
              placeholder="Describe what the product or process does, technically — the more specific, the more useful the comparison."
              className="rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 focus:outline-none dark:border-white/15 dark:bg-white/5"
            />
          </div>
        )}

        {error && (
          <div className="rounded-md border border-danger-500/30 bg-danger-500/10 px-4 py-3 text-sm text-danger-600 dark:text-danger-500">
            {error}
            {insufficientBalance && (
              <>
                {" "}
                <Link href="/billing" className="font-medium underline">
                  Add funds
                </Link>
              </>
            )}
          </div>
        )}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Running analysis…" : "Run analysis"}
          </button>
          {currentPrice != null && (
            <span className="text-sm text-black/60 dark:text-white/60">
              {formatUsd(currentPrice)}
              {mode === "COMPARISON" &&
                references.length > 1 &&
                prices?.COMPARISON_BASE != null &&
                prices?.COMPARISON_PER_ADDITIONAL != null && (
                  <span className="text-black/40 dark:text-white/40">
                    {" "}
                    ({formatUsd(prices.COMPARISON_BASE)} base + {references.length - 1} ×{" "}
                    {formatUsd(prices.COMPARISON_PER_ADDITIONAL)})
                  </span>
                )}
            </span>
          )}
        </div>
      </form>

      {result && (
        <div className="flex flex-col gap-4">
          {resultId && (
            <div className="flex justify-end">
              <ExportButtons id={resultId} />
            </div>
          )}
          <BriefingView result={result} regulatoryEnrichment={regulatoryEnrichment} />
        </div>
      )}
    </div>
  );
}
