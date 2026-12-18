import { NextResponse } from "next/server";
import type { ScoreboardRow } from "@/shared/contracts";

export async function GET() {
  const rows: ScoreboardRow[] = [];
  return NextResponse.json({ frozen: false, rows }, { status: 200 });
}
