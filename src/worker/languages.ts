import type { Language } from "@/shared/schemas";

export interface LanguageConfig {
  sourceFile: string;
  artifactFile: string;
  compileArgs: readonly string[];
  runArgs: readonly string[];
}

export const LANGUAGE_CONFIG: Record<Language, LanguageConfig> = {
  cpp: {
    sourceFile: "main.cpp",
    artifactFile: "main",
    compileArgs: ["/usr/bin/g++", "-O2", "-std=c++17", "-static", "-o", "main", "main.cpp"],
    runArgs: ["./main"],
  },
  python: {
    sourceFile: "main.py",
    artifactFile: "main.py",
    compileArgs: ["/usr/bin/python3", "-m", "py_compile", "main.py"],
    runArgs: ["/usr/bin/python3", "main.py"],
  },
};
