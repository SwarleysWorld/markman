import { describe, it, expect } from "vitest";
import { summarizeInputSummary } from "@/lib/analyses/summarizeInputSummary";

describe("summarizeInputSummary", () => {
  it("renders the new COMPARISON shape (subject + references)", () => {
    const result = summarizeInputSummary({
      subject: { identifier: "US1000000", title: null },
      references: [
        { identifier: "US2000000", title: null },
        { identifier: "US3000000", title: null },
      ],
    });
    expect(result).toBe("US1000000 vs. US2000000, US3000000");
  });

  it("still renders old stored rows from before v1.1 ({patents: [...]}) — history must not break on old data", () => {
    const result = summarizeInputSummary({
      patents: [
        { identifier: "US1000000", title: null },
        { identifier: "US2000000", title: null },
      ],
    });
    expect(result).toBe("US1000000, US2000000");
  });

  it("renders SINGLE_PATENT/PATENT_VS_PRODUCT's unchanged {patents: [...]} shape", () => {
    const result = summarizeInputSummary({ patents: [{ identifier: "US1000000", title: null }] });
    expect(result).toBe("US1000000");
  });

  it("falls back to an em dash for null/malformed input", () => {
    expect(summarizeInputSummary(null)).toBe("—");
    expect(summarizeInputSummary({})).toBe("—");
    expect(summarizeInputSummary("not an object")).toBe("—");
  });
});
