import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildIsolateCleanupArgs,
  buildIsolateInitArgs,
  buildIsolateRunArgs,
  compile,
  parseIsolateMeta,
  runTestInFreshBox,
} from "../../src/worker/sandbox";
import { LANGUAGE_CONFIG } from "../../src/worker/languages";

const LIMITS = { timeMs: 1000, memoryKb: 65_536, outputKb: 64 };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("language commands", () => {
  it("matches the documented compile and run commands", () => {
    expect(LANGUAGE_CONFIG.cpp.compileArgs).toEqual([
      "/usr/bin/g++",
      "-O2",
      "-std=c++17",
      "-static",
      "-o",
      "main",
      "main.cpp",
    ]);
    expect(LANGUAGE_CONFIG.cpp.runArgs).toEqual(["./main"]);
    expect(LANGUAGE_CONFIG.python.compileArgs).toEqual([
      "/usr/bin/python3",
      "-m",
      "py_compile",
      "main.py",
    ]);
    expect(LANGUAGE_CONFIG.python.runArgs).toEqual(["/usr/bin/python3", "main.py"]);
  });
});

describe("isolate argument builders", () => {
  it("initializes and cleans up using cgroups", () => {
    expect(buildIsolateInitArgs("0")).toEqual(["--cg", "--box-id=0", "--init"]);
    expect(buildIsolateCleanupArgs("0")).toEqual(["--cg", "--box-id=0", "--cleanup"]);
  });

  it("runs only the given command with limits and no shared network or extra dirs", () => {
    const args = buildIsolateRunArgs({
      boxId: "0",
      command: ["./main"],
      timeMs: 2000,
      memoryKb: 262_144,
      processes: 1,
      fsizeKb: 64,
      metaPath: "/tmp/meta.txt",
    });
    expect(args).toContain("--cg");
    expect(args).toContain("--box-id=0");
    expect(args).toContain("--processes=1");
    expect(args).toContain("--cg-mem=262144");
    expect(args).toContain("--time=2.000");
    expect(args).toContain("--wall-time=3.000");
    expect(args).toContain("--fsize=64");
    expect(args).toContain("--meta=/tmp/meta.txt");
    expect(args).not.toContain("--share-net");
    expect(args.some((arg) => arg.startsWith("--dir"))).toBe(false);
    expect(args.slice(args.indexOf("--") + 1)).toEqual(["./main"]);
  });
});

describe("parseIsolateMeta", () => {
  it("parses isolate key:value metadata", () => {
    const meta = parseIsolateMeta(
      [
        "time:0.123",
        "max-rss:2048",
        "status:TO",
        "exitcode:137",
        "cg-oom-killed:0",
        "killed:1",
        "message:Time limit exceeded",
      ].join("\n"),
    );
    expect(meta).toMatchObject({
      status: "TO",
      exitCode: 137,
      timeMs: 123,
      memoryKb: 2048,
      oomKilled: false,
      killed: true,
      message: "Time limit exceeded",
    });
  });

  it("falls back to system-error status when metadata is missing", () => {
    expect(parseIsolateMeta("").status).toBe("XX");
  });
});

describe("fake sandbox mode", () => {
  function enableFake() {
    vi.stubEnv("FAKE_SANDBOX", "1");
    vi.stubEnv("NODE_ENV", "test");
  }

  it("compiles and runs hello through a fresh box without executing code", async () => {
    enableFake();
    const compiled = await compile("cpp", "int main(){}", LIMITS);
    expect(compiled.ok).toBe(true);
    const dir = await mkdtemp(path.join(os.tmpdir(), "yeralti-test-"));
    try {
      const inputPath = path.join(dir, "1.in");
      await writeFile(inputPath, "42\n", "utf8");
      const result = await runTestInFreshBox("cpp", compiled.artifact!, inputPath, LIMITS);
      expect(result.status).toBe("OK");
      expect(result.stdout.toString("utf8")).toBe("42\n");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("simulates compile error, runtime failures, and fixed output", async () => {
    enableFake();
    const ce = await compile("cpp", "/*FAKE_CE*/", LIMITS);
    expect(ce).toMatchObject({ ok: false, systemError: false });
    const tleSource = "/*FAKE_TLE*/";
    const tleCompiled = await compile("cpp", tleSource, LIMITS);
    const dir = await mkdtemp(path.join(os.tmpdir(), "yeralti-test-"));
    try {
      const inputPath = path.join(dir, "1.in");
      await writeFile(inputPath, "x\n", "utf8");
      const tle = await runTestInFreshBox("cpp", tleCompiled.artifact!, inputPath, LIMITS);
      expect(tle.status).toBe("TO");
      const mle = await runTestInFreshBox("cpp", Buffer.from("FAKE_MLE"), inputPath, LIMITS);
      expect(mle.oomKilled).toBe(true);
      const rte = await runTestInFreshBox("cpp", Buffer.from("FAKE_RTE"), inputPath, LIMITS);
      expect(rte.status).toBe("SG");
      const fixed = await runTestInFreshBox(
        "cpp",
        Buffer.from("/*FAKE_OUT: 7 */"),
        inputPath,
        LIMITS,
      );
      expect(fixed.stdout.toString("utf8")).toBe("7");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("refuses FAKE_SANDBOX in production", async () => {
    vi.stubEnv("FAKE_SANDBOX", "1");
    vi.stubEnv("NODE_ENV", "production");
    await expect(compile("cpp", "int main(){}", LIMITS)).rejects.toMatchObject({
      code: "FAKE_SANDBOX_FORBIDDEN",
    });
  });
});
