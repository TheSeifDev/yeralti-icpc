export interface SimilarityResult {
  submissionId: string;
  comparedWith: string[];
  score: number;
  flagged: boolean;
  reason: string;
}

function normalize(source: string): string[] {
  return source
    .replace(/\/\/.*|\/\*[\s\S]*?\*\//g, " ")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, " STR ")
    .replace(/\b\d+(?:\.\d+)?\b/g, " NUM ")
    .replace(/\b[A-Za-z_]\w*\b/g, (token) =>
      /^(if|else|for|while|return|class|def|int|void|using|namespace|include)$/.test(token) ? token : " ID",
    )
    .match(/[A-Za-z_]+|NUM|STR|==|!=|<=|>=|&&|\|\||[^\s]/g) ?? [];
}

function fingerprints(tokens: string[], size = 9): Set<string> {
  const result = new Set<string>();
  for (let i = 0; i + size <= tokens.length; i += 1) result.add(tokens.slice(i, i + size).join(" "));
  return result;
}

export function compareSources(left: string, right: string): number {
  const a = fingerprints(normalize(left));
  const b = fingerprints(normalize(right));
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const item of a) if (b.has(item)) shared += 1;
  return shared / Math.min(a.size, b.size);
}

export async function analyzeSubmission(submissionId: string, sourceCode?: string, peers: Array<{ id: string; sourceCode: string }> = []): Promise<SimilarityResult> {
  const matches = peers.map((peer) => ({ id: peer.id, score: compareSources(sourceCode ?? "", peer.sourceCode) })).filter((item) => item.score >= 0.8);
  const score = matches.length ? Math.max(...matches.map((item) => item.score)) : 0;
  return {
    submissionId,
    comparedWith: matches.map((item) => item.id),
    score,
    flagged: score >= 0.8,
    reason: score >= 0.8 ? "HIGH_FINGERPRINT_OVERLAP" : "NO_SIGNIFICANT_OVERLAP",
  };
}
