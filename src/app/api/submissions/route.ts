import { NextResponse, type NextRequest } from "next/server";
import { parseCreateSubmissionInput, toSubmissionJob } from "@/shared/schemas";

export async function GET() {
  return NextResponse.json({ items: [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = parseCreateSubmissionInput(body);
  if (!parsed.ok || !parsed.data) {
    return NextResponse.json({ error: "VALIDATION_FAILED", details: parsed.errors }, { status: 400 });
  }

  const id = `sub_${Date.now()}`;
  const job = toSubmissionJob(id, parsed.data);
  return NextResponse.json({ accepted: true, submission: job }, { status: 201 });
}
