"use client"

import {
  ChatTurn,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_CHARS,
  StylistComponent,
  StylistEventSchema,
} from "@lib/stylist/protocol"
import { clx } from "@modules/common/components/ui"
import { useParams } from "next/navigation"
import { FormEvent, useEffect, useRef, useState } from "react"
import StylistProductCard from "./product-card"

type Message = {
  id: string
  role: "user" | "assistant"
  text: string
  components: StylistComponent[]
  status?: string
  error?: string
  pending?: boolean
}

const STORAGE_KEY = "stylist-conversation-v1"
const MAX_STORED = 40

const EXAMPLES = [
  "חולצה שחורה במידה M עד 100 ₪",
  "סניקרס לבנות מידה 42",
  "משהו נוח לבית בתקציב של 300 ₪",
  "מה יתאים לסווטשירט אפור?",
]

const newId = () => Math.random().toString(36).slice(2)

/**
 * What the model sees of earlier turns: the text, plus the names of the
 * products shown, so "the second one" still means something next turn.
 */
function toHistory(messages: Message[]): ChatTurn[] {
  return messages
    .filter((m) => !m.pending && !m.error)
    .map((m) => {
      const shown = m.components
        .flatMap((c) => (c.type === "product_list" ? c.products : []))
        .map((p) => `${p.title} (${p.id})`)
      const content = [m.text.trim(), shown.length ? `[מוצרים שהוצגו: ${shown.join(", ")}]` : ""]
        .filter(Boolean)
        .join("\n")
        .slice(0, 4000)
      return { role: m.role, content }
    })
    .filter((turn) => turn.content.length > 0)
    .slice(-MAX_HISTORY_MESSAGES)
}

export default function StylistChat() {
  const countryCode = useParams().countryCode as string
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [basicMode, setBasicMode] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored) setMessages(JSON.parse(stored))
    } catch {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  useEffect(() => {
    const done = messages.filter((m) => !m.pending).slice(-MAX_STORED)
    if (done.length) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(done))
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages])

  const update = (id: string, change: (m: Message) => Message) =>
    setMessages((current) => current.map((m) => (m.id === id ? change(m) : m)))

  const send = async (text: string) => {
    const message = text.trim().slice(0, MAX_MESSAGE_CHARS)
    if (!message || busy) return

    const history = toHistory(messages)
    const userMessage: Message = { id: newId(), role: "user", text: message, components: [] }
    const reply: Message = {
      id: newId(),
      role: "assistant",
      text: "",
      components: [],
      pending: true,
      status: "חושב…",
    }
    setMessages((current) => [...current, userMessage, reply])
    setInput("")
    setBusy(true)

    try {
      const response = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode, message, history }),
      })
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.message ?? "השירות לא זמין כרגע.")
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""
        for (const line of lines) {
          if (!line.trim()) continue
          const parsed = StylistEventSchema.safeParse(JSON.parse(line))
          if (!parsed.success) continue
          const event = parsed.data
          update(reply.id, (m) => {
            switch (event.type) {
              case "status":
                return { ...m, status: event.text }
              case "text":
                return { ...m, text: m.text + event.delta, status: undefined }
              case "component":
                return { ...m, components: [...m.components, event.component], status: undefined }
              case "error":
                return { ...m, error: event.message }
              case "done":
                setBasicMode(event.mode === "basic")
                return { ...m, pending: false, status: undefined }
            }
          })
        }
      }
    } catch (error) {
      update(reply.id, (m) => ({
        ...m,
        error: error instanceof Error ? error.message : "משהו השתבש.",
      }))
    } finally {
      update(reply.id, (m) => ({ ...m, pending: false, status: undefined }))
      setBusy(false)
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    send(input)
  }

  const clear = () => {
    setMessages([])
    window.localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-4">
      <div className="flex flex-1 flex-col gap-6" aria-live="polite">
        {messages.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-10 text-center">
            <p className="text-ui-fg-subtle">
              ספרו לי מה אתם מחפשים: לאיזה אירוע, באיזה סגנון, מידה ותקציב.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => send(example)}
                  className="rounded-full border border-ui-border-base px-4 py-2 txt-compact-small hover:border-ui-fg-base"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, index) => (
          <div
            key={m.id}
            className={clx("flex flex-col gap-3", m.role === "user" ? "items-start" : "items-end")}
            data-testid={`stylist-message-${m.role}`}
          >
            {m.text && (
              <div
                className={clx(
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2",
                  m.role === "user"
                    ? "bg-ui-fg-base text-ui-bg-base"
                    : "bg-ui-bg-subtle text-ui-fg-base"
                )}
              >
                {m.text}
              </div>
            )}
            {m.status && (
              <span className="txt-compact-small animate-pulse text-ui-fg-muted">{m.status}</span>
            )}
            {m.components.map((component, i) =>
              component.type === "product_list" ? (
                <div key={i} className="flex w-full flex-col gap-2">
                  {component.title && (
                    <span className="txt-compact-small-plus text-ui-fg-subtle">
                      {component.title}
                    </span>
                  )}
                  <div className="flex w-full gap-3 overflow-x-auto pb-2">
                    {component.products.map((product) => (
                      <StylistProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              ) : index === messages.length - 1 ? (
                <div key={i} className="flex flex-wrap justify-end gap-2">
                  {component.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      disabled={busy}
                      onClick={() => send(option)}
                      className="rounded-full border border-ui-border-base px-3 py-1 txt-compact-small hover:border-ui-fg-base disabled:opacity-50"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null
            )}
            {m.error && <span className="txt-compact-small text-ui-fg-error">{m.error}</span>}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={onSubmit}
        className="sticky bottom-0 flex flex-col gap-2 border-t border-ui-border-base bg-ui-bg-base py-4"
      >
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={MAX_MESSAGE_CHARS}
            placeholder="למשל: הופעה יומיומית בתקציב של 400 ₪"
            aria-label="הודעה לסטייליסט"
            className="min-w-0 flex-1 rounded-full border border-ui-border-base px-4 py-3 outline-none focus:border-ui-fg-base"
            data-testid="stylist-input"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="shrink-0 rounded-full bg-ui-fg-base px-6 py-3 text-ui-bg-base disabled:opacity-40"
            data-testid="stylist-send"
          >
            שליחה
          </button>
        </div>
        <div className="flex items-center justify-between txt-compact-xsmall text-ui-fg-muted">
          <span>
            {basicMode
              ? "מצב בסיסי: חיפוש לפי סוג פריט, צבע, מידה ומחיר."
              : "ההמלצות נוצרות על ידי AI. מחירים ומלאי נלקחים ישירות מהחנות."}
          </span>
          {messages.length > 0 && (
            <button type="button" onClick={clear} className="hover:text-ui-fg-base">
              שיחה חדשה
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
