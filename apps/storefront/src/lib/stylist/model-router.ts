import "server-only"

/**
 * Picks a model and effort level per kind of task (spec section 5.5), so
 * models can be swapped by configuration after benchmarking rather than in
 * code. Every tier can be overridden with environment variables, e.g.
 * STYLIST_MODEL_BALANCED=claude-sonnet-5-5 STYLIST_EFFORT_BALANCED=medium.
 */

export type ModelTier = "fast" | "balanced" | "reasoning"
export type Effort = "low" | "medium" | "high" | "xhigh" | "max"

export type ModelRoute = { model: string; effort: Effort }

const DEFAULT_MODEL = "claude-opus-5-5"

const DEFAULT_ROUTES: Record<ModelTier, ModelRoute> = {
  // Intent and filter extraction.
  fast: { model: DEFAULT_MODEL, effort: "low" },
  // Shopping conversation with tool calls: shoppers wait on every reply.
  balanced: { model: DEFAULT_MODEL, effort: "low" },
  // Multi-constraint outfit building (Phase 4).
  reasoning: { model: DEFAULT_MODEL, effort: "high" },
}

const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"]

export function routeFor(tier: ModelTier): ModelRoute {
  const key = tier.toUpperCase()
  const model = process.env[`STYLIST_MODEL_${key}`] || DEFAULT_ROUTES[tier].model
  const effortEnv = process.env[`STYLIST_EFFORT_${key}`] as Effort | undefined
  const effort =
    effortEnv && EFFORTS.includes(effortEnv) ? effortEnv : DEFAULT_ROUTES[tier].effort
  return { model, effort }
}

/**
 * The AI stylist runs only with an API key and when not switched off.
 * Without one the stylist answers in basic mode (rule-based search), which
 * is also the fallback when the model is unavailable (spec section 7.3).
 */
export function isAiEnabled(): boolean {
  if (process.env.STYLIST_AI === "off") return false
  return Boolean(process.env.ANTHROPIC_API_KEY)
}
