import { NextRequest, NextResponse } from "next/server"
import { runAiStylist, StylistUnavailableError } from "@lib/stylist/agent"
import { runBasicStylist } from "@lib/stylist/basic-agent"
import { isAiEnabled } from "@lib/stylist/model-router"
import { StylistEvent, StylistRequestSchema } from "@lib/stylist/protocol"
import { allowRequest } from "@lib/stylist/rate-limit"

export const dynamic = "force-dynamic"

/**
 * POST /api/stylist streams the stylist's reply as newline-delimited JSON
 * events (see `StylistEventSchema`).
 */
export async function POST(request: NextRequest) {
  const client =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allowRequest(client)) {
    return NextResponse.json(
      { message: "יותר מדי בקשות. נסו שוב בעוד דקה." },
      { status: 429 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 })
  }
  const parsed = StylistRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 })
  }
  const { countryCode, message, history } = parsed.data

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false
      const emit = (event: StylistEvent) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"))
        } catch {
          // The shopper closed the page; stop writing.
          closed = true
        }
      }

      let mode: "ai" | "basic" = "basic"
      try {
        if (isAiEnabled()) {
          try {
            await runAiStylist({
              countryCode,
              message,
              history,
              emit,
              signal: request.signal,
            })
            mode = "ai"
          } catch (error) {
            if (!(error instanceof StylistUnavailableError)) throw error
            console.warn(
              JSON.stringify({
                event: "stylist_fallback",
                reason: error.message.slice(0, 200),
              })
            )
            await runBasicStylist({ countryCode, message, history, emit })
          }
        } else {
          await runBasicStylist({ countryCode, message, history, emit })
        }
      } catch (error) {
        if (!request.signal.aborted) {
          console.error("stylist failed", error)
          emit({
            type: "error",
            message: "משהו השתבש. נסו שוב בעוד רגע.",
          })
        }
      }
      emit({ type: "done", mode })
      if (!closed) {
        closed = true
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  })
}
