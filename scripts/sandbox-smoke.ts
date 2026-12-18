import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { compareOutput } from "../src/server/judge/compare";
import { decideRunVerdict } from "../src/server/judge/verdict";
import { compile, runTestInFreshBox, sandboxMode } from "../src/worker/sandbox";
import type { Language, Verdict } from "../src/shared/schemas";

const LIMITS = { timeMs: 1000, memoryKb: 65_536, outputKb: 64 };

interface SmokeCase {
  name: string;
  language: Language;
  source: string;
  input: string;
  expected: string;
  expectedVerdict: Verdict;
}

const CASES: SmokeCase[] = [
  {
    name: "cpp-ac",
    language: "cpp",
    source: `#include <iostream>\nint main(){int x; std::cin >> x; std::cout << x << "\\n";}\n`,
    input: "42\n",
    expected: "42\n",
    expectedVerdict: "AC",
  },
  {
    name: "cpp-tle",
    language: "cpp",
    source: `/*FAKE_TLE*/ int main(){while(true){}}\n`,
    input: "1\n",
    expected: "1\n",
    expectedVerdict: "TLE",
  },
  {
    name: "python-ac",
    language: "python",
    source: `x = input()\nprint(x)\n`,
    input: "hello\n",
    expected: "hello\n",
    expectedVerdict: "AC",
  },
];

async function main() {
  const mode = sandboxMode();
  console.log(`sandbox smoke mode: ${mode}`);
  const tmp = await mkdtemp(path.join(os.tmpdir(), "yeralti-smoke-"));
  try {
    for (const testCase of CASES) {
      const compiled = await compile(testCase.language, testCase.source, LIMITS);
      if (!compiled.ok || !compiled.artifact) {
        throw new Error(`${testCase.name}: compile failed (${compiled.compileLog})`);
      }
      const inputPath = path.join(tmp, `${testCase.name}.in`);
      await writeFile(inputPath, testCase.input, "utf8");
      const result = await runTestInFreshBox(
        testCase.language,
        compiled.artifact,
        inputPath,
        LIMITS,
      );
      if (result.outputLimitExceeded) {
        throw new Error(`${testCase.name}: output limit exceeded`);
      }
      const decision = decideRunVerdict(result, () =>
        compareOutput(result.stdout.toString("utf8"), testCase.expected),
      );
      if (decision.kind !== "done" || decision.verdict !== testCase.expectedVerdict) {
        throw new Error(
          `${testCase.name}: expected ${testCase.expectedVerdict}, got ${
            decision.kind === "done" ? decision.verdict : "system_error"
          }`,
        );
      }
      console.log(`${testCase.name}: ${decision.verdict}`);
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
