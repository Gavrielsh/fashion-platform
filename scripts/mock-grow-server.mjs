// A local stand-in for Grow's payments API, for development without Grow credentials.
// It implements the calls the backend makes and lets you "pay" a process.
//
//   node scripts/mock-grow-server.mjs            # listens on http://localhost:4010
//   GROW_API_URL=http://localhost:4010 GROW_USER_ID=test GROW_PAGE_CODE=test (backend env)
//
// Opening a payment link in the browser pays it at once and returns to the store's
// success URL, as if the shopper paid on Grow's page. `curl -X POST .../pay/<processId>`
// pays without the redirect. Either way the server-to-server notification is sent
// to the process's notifyUrl.

import http from "node:http"
import { randomBytes } from "node:crypto"

const PORT = Number(process.env.PORT ?? 4010)
const processes = new Map()
let nextId = 700000

const ok = (data) => ({ status: 1, err: "", data })
const fail = (message) => ({ status: 0, err: { id: 1, message }, data: "" })

async function readForm(req) {
  const chunks = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  const request = new Request("http://local", { method: "POST", headers: req.headers, body: Buffer.concat(chunks) })
  return Object.fromEntries(await request.formData())
}

const handlers = {
  createPaymentProcess(f) {
    for (const key of ["pageCode", "userId", "sum", "successUrl", "cancelUrl", "description", "pageField[fullName]", "pageField[phone]"]) {
      if (!f[key]) {
        return fail(`missing ${key}`)
      }
    }
    const processId = String(nextId++)
    const processToken = randomBytes(16).toString("hex")
    processes.set(processId, { processId, processToken, fields: f, transactions: [], approved: false })
    return ok({ processId, processToken, url: `http://localhost:${PORT}/pay/${processId}` })
  },
  getPaymentProcessInfo(f) {
    const p = processes.get(f.processId)
    if (!p || p.processToken !== f.processToken) {
      return fail("process not found")
    }
    return ok({ processId: p.processId, processToken: p.processToken, customField: [], transactions: p.transactions })
  },
  approveTransaction(f) {
    const p = processes.get(f.processId)
    if (p) {
      p.approved = true
    }
    return ok({})
  },
  refundTransaction(f) {
    for (const p of processes.values()) {
      const t = p.transactions.find((t) => t.transactionId === f.transactionId && t.transactionToken === f.transactionToken)
      if (t) {
        t.refunded = Number(f.refundSum)
        return ok({ refundTransactionId: `r${t.transactionId}` })
      }
    }
    return fail("transaction not found")
  },
}

async function pay(processId, res, redirect) {
  const p = processes.get(processId)
  if (!p) {
    res.writeHead(404).end("unknown process")
    return
  }
  const transaction = {
    transactionId: String(900000 + Number(processId)),
    transactionToken: randomBytes(8).toString("hex"),
    asmachta: String(Math.floor(Math.random() * 1e6)),
    statusCode: "2",
    status: "שולם",
    sum: p.fields.sum,
    cardSuffix: "4580",
    cardBrand: "Visa",
  }
  p.transactions.push(transaction)

  if (p.fields.notifyUrl) {
    const body = new URLSearchParams({ status: "1", err: "" })
    for (const [key, value] of Object.entries({ ...transaction, processId: p.processId, processToken: p.processToken })) {
      body.set(`data[${key}]`, value)
    }
    if (p.fields.cField1) {
      body.set("data[customFields][cField1]", p.fields.cField1)
    }
    const notify = await fetch(p.fields.notifyUrl, { method: "POST", body }).catch((e) => ({ status: e.message }))
    console.log(`notified ${p.fields.notifyUrl}: ${notify.status}`)
  }
  if (redirect) {
    res.writeHead(302, { location: p.fields.successUrl }).end()
    return
  }
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ paid: true, successUrl: p.fields.successUrl }))
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`)
    const payMatch = /^\/pay\/(\d+)$/.exec(url.pathname)
    if (payMatch) {
      // GET is the shopper's browser on the payment page: pay and return to the store.
      return pay(payMatch[1], res, req.method === "GET")
    }
    const state = /^\/state\/(\d+)$/.exec(url.pathname)
    if (state) {
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(processes.get(state[1]) ?? null))
    }
    const method = url.pathname.split("/").pop()
    const handler = handlers[method]
    if (req.method !== "POST" || !handler) {
      return res.writeHead(404).end()
    }
    const fields = await readForm(req)
    const answer = handler(fields)
    console.log(`${method} -> ${answer.status === 1 ? "ok" : answer.err.message}`)
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(answer))
  })
  .listen(PORT, () => console.log(`Mock Grow API on http://localhost:${PORT}`))
