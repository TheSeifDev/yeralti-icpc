export function normalizeOutputLines(text: string): string[] {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd());
  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
}

export function compareOutput(actual: string, expected: string): boolean {
  const actualLines = normalizeOutputLines(actual);
  const expectedLines = normalizeOutputLines(expected);
  if (actualLines.length !== expectedLines.length) {
    return false;
  }
  return actualLines.every((line, index) => line === expectedLines[index]);
}
