import { getSql } from "@/server/db/client";
import { AppError } from "@/server/errors";
import {
  uuidSchema,
  type ContestantProblemDetail,
  type Language,
  type ProblemSummary,
} from "@/shared/schemas";

interface ProblemRow {
  id: string;
  code: string;
  title: string;
  time_ms: number;
  memory_kb: number;
  output_kb: number;
  statement_md: string;
}

function toSummary(row: ProblemRow): ProblemSummary {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    timeMs: row.time_ms,
    memoryKb: row.memory_kb,
    outputKb: row.output_kb,
  };
}

export async function listContestantProblems(): Promise<ProblemSummary[]> {
  const rows = await getSql()<ProblemRow[]>`
    SELECT p.id, p.code, p.title, p.time_ms, p.memory_kb, p.output_kb, p.statement_md
    FROM problems p
    JOIN contests c ON c.id = p.contest_id
    WHERE p.published = true
      AND c.starts_at <= now()
      AND c.id = (
        SELECT id FROM contests
        WHERE starts_at <= now()
        ORDER BY starts_at DESC, id DESC
        LIMIT 1
      )
    ORDER BY p.code ASC
  `;
  return rows.map(toSummary);
}

export async function getContestantProblem(problemId: string): Promise<ContestantProblemDetail> {
  if (!uuidSchema.safeParse(problemId).success) {
    throw new AppError("INVALID_ID", 400, "Invalid problem id");
  }
  const sql = getSql();
  const rows = await sql<ProblemRow[]>`
    SELECT p.id, p.code, p.title, p.time_ms, p.memory_kb, p.output_kb, p.statement_md
    FROM problems p
    JOIN contests c ON c.id = p.contest_id
    WHERE p.id = ${problemId}
      AND p.published = true
      AND c.starts_at <= now()
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) throw new AppError("PROBLEM_NOT_FOUND", 404, "Problem not found");
  const templates = await sql<{ language: Language; code: string }[]>`
    SELECT language, code FROM templates
    WHERE problem_id = ${problemId}
    ORDER BY language ASC
  `;
  return {
    ...toSummary(row),
    statementMd: row.statement_md,
    templates: templates.map((template) => ({
      language: template.language,
      code: template.code,
    })),
  };
}
