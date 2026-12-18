import { describe, expect, it } from "vitest";
import { decideRunVerdict, type IsolateMeta } from "../../src/server/judge/verdict";

const OK: IsolateMeta = {
  status: "OK",
  exitCode: 0,
  timeMs: 10,
  memoryKb: 1024,
  oomKilled: false,
  killed: false,
  message: "",
};

describe("decideRunVerdict", () => {
  it("maps status=XX to system_error before any other signal", () => {
    const decision = decideRunVerdict(
      { ...OK, status: "XX", oomKilled: true, exitCode: 1 },
      () => true,
    );
    expect(decision.kind).toBe("system_error");
  });

  it("maps cg-oom-killed to MLE before TLE/RTE checks", () => {
    expect(decideRunVerdict({ ...OK, status: "TO", oomKilled: true }, () => true)).toEqual({
      kind: "done",
      verdict: "MLE",
    });
  });

  it("maps status=TO to TLE", () => {
    expect(decideRunVerdict({ ...OK, status: "TO", killed: true }, () => true)).toEqual({
      kind: "done",
      verdict: "TLE",
    });
  });

  it("maps status=SG and RE to RTE", () => {
    expect(decideRunVerdict({ ...OK, status: "SG" }, () => true)).toEqual({
      kind: "done",
      verdict: "RTE",
    });
    expect(decideRunVerdict({ ...OK, status: "RE", exitCode: 1 }, () => true)).toEqual({
      kind: "done",
      verdict: "RTE",
    });
  });

  it("compares output when execution completed normally", () => {
    expect(decideRunVerdict(OK, () => true)).toEqual({ kind: "done", verdict: "AC" });
    expect(decideRunVerdict(OK, () => false)).toEqual({ kind: "done", verdict: "WA" });
  });

  it("does not silently accept a nonzero exit code", () => {
    expect(decideRunVerdict({ ...OK, exitCode: 3 }, () => true)).toEqual({
      kind: "done",
      verdict: "RTE",
    });
  });

  it("fails closed on an unknown isolate status", () => {
    expect(decideRunVerdict({ ...OK, status: "WEIRD" }, () => true).kind).toBe("system_error");
  });
});
