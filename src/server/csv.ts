const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export function sanitizeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  const neutralized = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function toSafeCsv(headers: readonly string[], rows: ReadonlyArray<readonly unknown[]>): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return [headerLine, ...bodyLines].join("\n");
}
