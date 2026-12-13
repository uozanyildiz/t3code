// oxlint-disable t3code/no-untranslated-copy -- Personal fork feature: English-only copy keeps the upstream GT catalogs untouched, so rebases stay conflict-free.
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import type { OrchestrationV2ProviderTurnTokenUsage } from "@t3tools/contracts";
import { ClockAlertIcon } from "lucide-react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useFormattingLocale } from "../../i18n/I18nProvider";
import { formatContextWindowTokens } from "../../lib/contextWindow";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import {
  derivePromptCacheState,
  formatMinutes,
  PROMPT_CACHE_EXPIRY_WARNING_MS,
  type PromptCacheState,
} from "./composerContextMeter.logic";

/** Footer chip with the conversation's context use and its prompt cache countdown. */
export function ComposerContextMeter(props: {
  readonly contextWindow: ContextWindowSnapshot | null;
  readonly liveUsage: OrchestrationV2ProviderTurnTokenUsage | null;
  readonly providerDriverKind: string | null;
}) {
  const locale = useFormattingLocale();
  const nowMinute = useNowMinute();
  const { contextWindow } = props;
  if (contextWindow === null) return null;

  const cache = derivePromptCacheState(
    props.liveUsage,
    props.providerDriverKind,
    Date.parse(`${nowMinute}:00.000Z`),
  );
  const maxTokens =
    contextWindow.maxTokens != null && contextWindow.maxTokens > 0 ? contextWindow.maxTokens : null;
  const usedPercent =
    contextWindow.usedPercentage === null ? null : Math.round(contextWindow.usedPercentage);
  const cacheNeedsAttention =
    cache.kind === "expired" ||
    (cache.kind === "warm" && cache.remainingMs <= PROMPT_CACHE_EXPIRY_WARNING_MS);
  const tone =
    usedPercent !== null && usedPercent >= 90
      ? "error"
      : (usedPercent !== null && usedPercent >= 80) || cacheNeedsAttention
        ? "warning"
        : null;
  const used = formatContextWindowTokens(contextWindow.usedTokens, locale);
  const label =
    maxTokens === null ? used : `${used} / ${formatContextWindowTokens(maxTokens, locale)}`;

  return (
    <SharedTooltipTrigger
      render={
        <Button
          type="button"
          variant={
            tone === "error"
              ? "ghost-destructive"
              : tone === "warning"
                ? "ghost-warning"
                : "ghost-muted"
          }
          size="xs"
          data-chat-composer-context-meter="true"
          aria-label={`Context ${label}${cacheNeedsAttention ? ", prompt cache needs attention" : ""}`}
        />
      }
      label={
        <span className="grid gap-0.5">
          <span className="text-foreground">
            {usedPercent !== null ? `Context: ${usedPercent}% used` : `Context: ${used} tokens`}
          </span>
          {maxTokens !== null ? (
            <span className="text-muted-foreground">
              {`${contextWindow.usedTokens.toLocaleString(locale)} of ${maxTokens.toLocaleString(locale)} tokens, ${(contextWindow.remainingTokens ?? 0).toLocaleString(locale)} left`}
            </span>
          ) : null}
          {contextWindow.autoCompactThreshold != null ? (
            <span className="text-muted-foreground">
              {`Auto-compacts at ${formatContextWindowTokens(contextWindow.autoCompactThreshold, locale)}`}
            </span>
          ) : null}
          <span
            className={cacheNeedsAttention ? "text-warning-foreground" : "text-muted-foreground"}
          >
            {describeCache(cache, contextWindow.usedTokens, locale)}
          </span>
        </span>
      }
    >
      {cacheNeedsAttention ? <ClockAlertIcon /> : null}
      <span className="tabular-nums">{label}</span>
    </SharedTooltipTrigger>
  );
}

function describeCache(
  cache: PromptCacheState,
  usedTokens: number,
  locale: string | undefined,
): string {
  if (cache.kind === "unknown") return "Prompt cache: unknown for this provider";
  const suffix = cache.estimated ? " (estimated)" : "";
  if (cache.kind === "warm") {
    const at = new Date(cache.expiresAtMs).toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `Prompt cache: expires in ${formatMinutes(cache.remainingMs)}, at ${at}${suffix}`;
  }
  return `Prompt cache: expired ${formatMinutes(cache.remainingMs)} ago${suffix}. The next message re-reads ${formatContextWindowTokens(usedTokens, locale)} tokens without cache.`;
}
