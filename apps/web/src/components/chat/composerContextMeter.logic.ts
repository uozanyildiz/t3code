import type { OrchestrationV2ProviderTurnTokenUsage } from "@t3tools/contracts";

/**
 * Cache lifetimes for turns whose provider reports none. Only Claude reports a TTL (1h on
 * subscriptions, 5m on API keys), so these are estimates and the meter labels them as such.
 */
const ESTIMATED_PROMPT_CACHE_TTL_MS: Readonly<Record<string, number>> = {
  // A fully cached Claude request reports no TTL but keeps the subscription's 1h cache.
  claudeAgent: 60 * 60_000,
  // OpenAI documents a 30-minute minimum lifetime for current models.
  codex: 30 * 60_000,
  // OpenCode sends no TTL, so the endpoint decides; the user's OpenCode Go setup keeps about an hour.
  opencode: 60 * 60_000,
};

export type PromptCacheState =
  | { readonly kind: "unknown" }
  | {
      readonly kind: "warm" | "expired";
      readonly expiresAtMs: number;
      /** Positive while warm, negative once expired. */
      readonly remainingMs: number;
      readonly estimated: boolean;
    };

export function derivePromptCacheState(
  usage: OrchestrationV2ProviderTurnTokenUsage | null,
  providerDriverKind: string | null,
  nowMs: number,
): PromptCacheState {
  if (usage === null) return { kind: "unknown" };
  const reportedExpiry =
    usage.promptCacheExpiresAt === undefined ? Number.NaN : Date.parse(usage.promptCacheExpiresAt);
  const ttlMs =
    usage.promptCacheTtlMs ??
    (providerDriverKind === null ? undefined : ESTIMATED_PROMPT_CACHE_TTL_MS[providerDriverKind]);
  const expiresAtMs = Number.isFinite(reportedExpiry)
    ? reportedExpiry
    : ttlMs === undefined
      ? Number.NaN
      : Date.parse(usage.updatedAt) + ttlMs;
  if (!Number.isFinite(expiresAtMs)) return { kind: "unknown" };
  const remainingMs = expiresAtMs - nowMs;
  return {
    kind: remainingMs > 0 ? "warm" : "expired",
    expiresAtMs,
    remainingMs,
    estimated: !Number.isFinite(reportedExpiry) && usage.promptCacheTtlMs === undefined,
  };
}

/**
 * Warns relative to the provider's own compaction point when it reports one (Claude compacts at
 * window minus 33k, so fixed 80/90% bands would turn red too late or never).
 */
export function deriveContextTone(
  usedTokens: number,
  usedPercent: number,
  autoCompactThreshold: number | null | undefined,
): "warning" | "error" | null {
  if (autoCompactThreshold != null && autoCompactThreshold > 0) {
    const ratio = usedTokens / autoCompactThreshold;
    return ratio >= 1 ? "error" : ratio >= 0.9 ? "warning" : null;
  }
  return usedPercent >= 90 ? "error" : usedPercent >= 80 ? "warning" : null;
}

export function formatMinutes(ms: number): string {
  const minutes = Math.max(1, Math.round(Math.abs(ms) / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}
