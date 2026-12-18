import { describe, expect, it } from "vitest";
import { compareOutput, normalizeOutputLines } from "../../src/server/judge/compare";

describe("compareOutput", () => {
  it("accepts exact output", () => {
    expect(compareOutput("1 2\n3\n", "1 2\n3\n")).toBe(true);
  });

  it("trims trailing whitespace on each line", () => {
    expect(compareOutput("1 2   \n3\t\n", "1 2\n3\n")).toBe(true);
  });

  it("ignores trailing blank lines only", () => {
    expect(compareOutput("a\n\n\n", "a")).toBe(true);
    expect(compareOutput("\na", "a")).toBe(false);
    expect(compareOutput("a\n\nb", "a\nb")).toBe(false);
  });

  it("rejects extra spaces at the start of a line", () => {
    expect(compareOutput(" 1\n", "1\n")).toBe(false);
  });

  it("normalizes CRLF input", () => {
    expect(normalizeOutputLines("a\r\nb\r\n")).toEqual(["a", "b"]);
  });
});
