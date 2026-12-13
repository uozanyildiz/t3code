// oxlint-disable t3code/no-untranslated-copy -- Personal fork feature: English-only copy keeps the upstream GT catalogs untouched, so rebases stay conflict-free.
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import type { OrchestrationV2ProviderTurnTokenUsage } from "@t3tools/contracts";
import { ClockAlertIcon } from "lucide-react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useFormattingLocale } from "../../i18n/I18nProvider";
import { formatContextWindowTokens } from "../../lib/contextWindow";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import {
  deriveContextTone,
  derivePromptCacheState,
  formatMinutes,
} from "./composerContextMeter.logic";

const RING_RADIUS = 6;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Footer ring with the conversation's context use; a clock appears once the prompt cache expired. */
export function ComposerContextMeter(props: {
  readonly contextWindow: ContextWindowSnapshot | null;
  readonly liveUsage: OrchestrationV2ProviderTurnTokenUsage | null;
  readonly providerDriverKind: string | null;
}) {
  const locale = useFormattingLocale();
  const nowMinute = useNowMinute();
  const { contextWindow } = props;
  if (contextWindow === null || contextWindow.usedPercentage === null) return null;

  const cache = derivePromptCacheState(
    props.liveUsage,
    props.providerDriverKind,
    Date.parse(`${nowMinute}:00.000Z`),
  );
  const usedPercent = Math.round(contextWindow.usedPercentage);
  const tone = deriveContextTone(
    contextWindow.usedTokens,
    usedPercent,
    contextWindow.autoCompactThreshold,
  );
  const toneClass =
    tone === "error"
      ? "text-error-foreground"
      : tone === "warning"
        ? "text-warning-foreground"
        : "text-muted-foreground";
  const left = formatContextWindowTokens(contextWindow.remainingTokens, locale);
  const cacheLine =
    cache.kind === "unknown"
      ? null
      : cache.kind === "expired"
        ? "Cache expired"
        : `Cache ${cache.estimated ? "~" : ""}${formatMinutes(cache.remainingMs)}`;

  return (
    <SharedTooltipTrigger
      render={
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          data-chat-composer-context-meter="true"
          aria-label={`${usedPercent}% context used${cache.kind === "expired" ? ", prompt cache expired" : ""}`}
        />
      }
      label={
        <span className="grid gap-0.5">
          <span>{`${usedPercent}% · ${left} left`}</span>
          {cacheLine !== null ? (
            <span
              className={
                cache.kind === "expired" ? "text-warning-foreground" : "text-muted-foreground"
              }
            >
              {cacheLine}
            </span>
          ) : null}
        </span>
      }
    >
      {cache.kind === "expired" ? <ClockAlertIcon className="text-warning-foreground" /> : null}
      <span className={cn("tabular-nums", toneClass)}>{`${usedPercent}%`}</span>
      <svg viewBox="0 0 16 16" aria-hidden className={cn("-rotate-90", toneClass)}>
        <circle
          cx="8"
          cy="8"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="2"
          className="stroke-border"
        />
        <circle
          cx="8"
          cy="8"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={`${(RING_CIRCUMFERENCE * Math.min(100, usedPercent)) / 100} ${RING_CIRCUMFERENCE}`}
        />
      </svg>
    </SharedTooltipTrigger>
  );
}
