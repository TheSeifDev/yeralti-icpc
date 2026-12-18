import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import {
  formatSseEvent,
  SSE_HEARTBEAT,
  subscribeTeamSubmissions,
} from "@/server/judge/submission-events";

const HEARTBEAT_INTERVAL_MS = 15_000;

export async function GET(request: NextRequest) {
  let session;
  try {
    session = await requireRole(request, ["contestant"]);
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Internal error" } },
      { status: 500 },
    );
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    unsubscribe?.();
    unsubscribe = null;
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stop = await subscribeTeamSubmissions(session.teamId, (event) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(formatSseEvent(event)));
          } catch {
            cleanup();
          }
        });
        if (closed || request.signal.aborted) {
          stop();
          cleanup();
          return;
        }
        unsubscribe = stop;
        controller.enqueue(encoder.encode(": connected\n\n"));
        heartbeat = setInterval(() => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(SSE_HEARTBEAT));
          } catch {
            cleanup();
          }
        }, HEARTBEAT_INTERVAL_MS);
        request.signal.addEventListener(
          "abort",
          () => {
            cleanup();
            try {
              controller.close();
            } catch {
              // Stream already closed.
            }
          },
          { once: true },
        );
      } catch (error) {
        cleanup();
        try {
          controller.error(error);
        } catch {
          // Stream already closed.
        }
      }
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
