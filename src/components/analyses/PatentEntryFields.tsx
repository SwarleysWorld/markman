"use client";

import { useState } from "react";

export interface PatentEntryValue {
  patentNumber: string;
  pastedTitle: string;
  pastedClaimsText: string;
  pastedDescriptionText: string;
}

export function emptyPatentEntry(): PatentEntryValue {
  return { patentNumber: "", pastedTitle: "", pastedClaimsText: "", pastedDescriptionText: "" };
}

const inputClass =
  "rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 focus:outline-none dark:border-white/15 dark:bg-white/5";

export function PatentEntryFields({
  index,
  label,
  value,
  onChange,
  onRemove,
}: {
  index: number;
  label?: string;
  value: PatentEntryValue;
  onChange: (value: PatentEntryValue) => void;
  onRemove?: () => void;
}) {
  const [showPaste, setShowPaste] = useState(false);

  return (
    <div className="flex flex-col gap-3 rounded-md border border-black/10 p-4 dark:border-white/10">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-black/50 uppercase dark:text-white/50">{label ?? `Patent ${index + 1}`}</p>
        {onRemove && (
          <button type="button" onClick={onRemove} className="text-xs text-danger-600 hover:underline dark:text-danger-500">
            Remove
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-black/60 dark:text-white/60">Patent number</label>
        <input
          type="text"
          placeholder="e.g. US6285999B1 or 6,285,999"
          value={value.patentNumber}
          onChange={(e) => onChange({ ...value, patentNumber: e.target.value })}
          className={inputClass}
        />
        <p className="text-xs text-black/40 dark:text-white/40">
          Fetched automatically from Google Patents. If that doesn&apos;t work — non-US patents, pending
          applications — paste the text below instead.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setShowPaste((v) => !v)}
        className="self-start text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
      >
        {showPaste ? "Hide paste fields" : "Paste the text instead"}
      </button>

      {showPaste && (
        <div className="flex flex-col gap-3 border-t border-black/10 pt-3 dark:border-white/10">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-black/60 dark:text-white/60">Title (optional)</label>
            <input
              type="text"
              value={value.pastedTitle}
              onChange={(e) => onChange({ ...value, pastedTitle: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-black/60 dark:text-white/60">Claims text</label>
            <textarea
              rows={6}
              value={value.pastedClaimsText}
              onChange={(e) => onChange({ ...value, pastedClaimsText: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-black/60 dark:text-white/60">
              Specification / description (optional)
            </label>
            <textarea
              rows={4}
              value={value.pastedDescriptionText}
              onChange={(e) => onChange({ ...value, pastedDescriptionText: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      )}
    </div>
  );
}
