#!/usr/bin/env node
/**
 * A stand-in for the Claude Messages API, so the AI stylist's tool loop can
 * be tested in CI without an API key or spend. It plays a fixed script:
 *
 *   1. search_products for black shirts,
 *   2. show_products with the first id the search returned,
 *   3. a short closing text.
 *
 * Start it, then run the storefront with
 *   ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://localhost:4020
 *
 * A message containing "מזויף" makes it try to show an invented product id.
 *
 * GET /requests returns the request bodies it received, for assertions.
 */
import http from "node:http"

const PORT = Number(process.env.MOCK_ANTHROPIC_PORT ?? 4020)
const requests = []

function sse(res, events) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "request-id": "req_mock",
  })
  for (const event of events) {
    res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
  }
  res.end()
}

function message(content, stopReason) {
  const start = {
    type: "message_start",
    message: {
      id: `msg_mock_${requests.length}`,
      type: "message",
      role: "assistant",
      model: "claude-opus-5-5",
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 100, output_tokens: 0 },
    },
  }
  const blocks = content.flatMap((block, index) => {
    if (block.type === "text") {
      return [
        { type: "content_block_start", index, content_block: { type: "text", text: "" } },
        { type: "content_block_delta", index, delta: { type: "text_delta", text: block.text } },
        { type: "content_block_stop", index },
      ]
    }
    return [
      {
        type: "content_block_start",
        index,
        content_block: { type: "tool_use", id: block.id, name: block.name, input: {} },
      },
      {
        type: "content_block_delta",
        index,
        delta: { type: "input_json_delta", partial_json: JSON.stringify(block.input) },
      },
      { type: "content_block_stop", index },
    ]
  })
  return [
    start,
    ...blocks,
    {
      type: "message_delta",
      delta: { stop_reason: stopReason, stop_sequence: null },
      usage: { output_tokens: 20 },
    },
    { type: "message_stop" },
  ]
}

function toolResults(body) {
  return body.messages
    .filter((m) => m.role === "user" && Array.isArray(m.content))
    .flatMap((m) => m.content.filter((b) => b.type === "tool_result"))
}

function lastUserText(body) {
  const last = [...body.messages].reverse().find((m) => typeof m.content === "string")
  return last?.content ?? ""
}

function reply(body) {
  const results = toolResults(body)
  // "מזויף" (fake) asks the mock to show an id it never searched for.
  if (lastUserText(body).includes("מזויף")) {
    if (results.length === 0) {
      return message(
        [
          {
            type: "tool_use",
            id: "toolu_fake",
            name: "show_products",
            input: { product_ids: ["prod_invented"] },
          },
        ],
        "tool_use"
      )
    }
    return message([{ type: "text", text: "לא מצאתי." }], "end_turn")
  }
  if (results.length === 0) {
    return message(
      [
        { type: "text", text: "בודק מה יש במלאי. " },
        {
          type: "tool_use",
          id: "toolu_search",
          name: "search_products",
          input: { category: "shirts", color: "שחור" },
        },
      ],
      "tool_use"
    )
  }
  if (results.length === 1) {
    const found = JSON.parse(results[0].content)
    const ids = found.products.map((p) => p.id).slice(0, 1)
    return message(
      [
        {
          type: "tool_use",
          id: "toolu_show",
          name: "show_products",
          input: { product_ids: ids, title: "חולצות שחורות" },
        },
      ],
      "tool_use"
    )
  }
  return message([{ type: "text", text: "הנה חולצה שחורה שתתאים לך." }], "end_turn")
}

http
  .createServer((req, res) => {
    if (req.method === "GET" && req.url === "/requests") {
      res.writeHead(200, { "Content-Type": "application/json" })
      res.end(JSON.stringify(requests))
      return
    }
    if (req.method !== "POST" || !req.url?.startsWith("/v1/messages")) {
      res.writeHead(404).end()
      return
    }
    let raw = ""
    req.on("data", (chunk) => (raw += chunk))
    req.on("end", () => {
      const body = JSON.parse(raw)
      requests.push(body)
      sse(res, reply(body))
    })
  })
  .listen(PORT, () => console.log(`mock Anthropic API on :${PORT}`))
