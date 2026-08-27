import { describe, it, expect } from "vitest";
import { normalizePatentNumber } from "@/lib/patents/fetch";

describe("normalizePatentNumber", () => {
  it("adds a US prefix to a bare number", () => {
    expect(normalizePatentNumber("6285999")).toBe("US6285999");
  });

  it("strips commas and spaces", () => {
    expect(normalizePatentNumber("6,285,999")).toBe("US6285999");
    expect(normalizePatentNumber("US 6,285,999 B1")).toBe("US6285999B1");
  });

  it("uppercases and leaves an already-prefixed number alone", () => {
    expect(normalizePatentNumber("us6285999b1")).toBe("US6285999B1");
  });
});
