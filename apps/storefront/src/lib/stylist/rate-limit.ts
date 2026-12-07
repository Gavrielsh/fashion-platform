import "server-only"

/**
 * A per-client sliding window in memory. Good enough for one server
 * process; with several instances this should move to Redis.
 */
const WINDOW_MS = 60_000
const MAX_REQUESTS = 15
const hits = new Map<string, number[]>()

export function allowRequest(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS)
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 10_000) {
    for (const [k, times] of hits) {
      if (!times.some((time) => now - time < WINDOW_MS)) hits.delete(k)
    }
  }
  return true
}
