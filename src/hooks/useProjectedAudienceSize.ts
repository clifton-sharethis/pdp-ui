import { useEffect, useRef, useState } from "react";

import { API } from "@/lib/services/api";
import { Audience } from "@/models/Audience";
import { Conversation } from "@/models/Conversation";
import {
  ActionDelta,
  ActionName,
  FiltersSuggestion,
  KeywordsSuggestion,
} from "@/models/HistoryItem/Common";

interface UseProjectedAudienceSizeOptions {
  /**
   * Debounce delay in milliseconds
   * @default 300
   */
  debounceMs?: number;
}

const PROJECTABLE_ACTIONS: ActionName[] = [
  "set_keywords",
  "set_filters",
  "set_predictors",
];

export default function useProjectedAudienceSize(
  conversation: Conversation | undefined,
  actionName: ActionName | undefined,
  delta: ActionDelta,
  options?: UseProjectedAudienceSizeOptions
) {
  const { debounceMs = 300 } = options || {};

  // MARK: resources
  const requestIdRef = useRef(0);
  const conversationRef = useRef(conversation);
  conversationRef.current = conversation;

  // MARK: state
  const [projectedSize, setProjectedSize] = useState<number>(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isError, setIsError] = useState(false);

  // MARK: memos
  const deltaKey = JSON.stringify(delta);
  const dataSourceId = conversation?.dataSource?._id;
  const canProject =
    !!actionName && PROJECTABLE_ACTIONS.includes(actionName);

  // MARK: effects
  useEffect(
    function calculateProjectedSizeDebounced() {
      if (!canProject || !dataSourceId) {
        setProjectedSize(0);
        setIsCalculating(false);
        return;
      }

      setIsCalculating(true);
      setIsError(false);

      const currentRequestId = ++requestIdRef.current;

      const timeoutId = setTimeout(async () => {
        try {
          const conv = conversationRef.current;
          const projectedAudience = applyDeltaToAudience(
            conv?.audience,
            actionName!,
            delta
          );

          const result = await API.calculateScale({
            audience: projectedAudience,
            data_source: dataSourceId,
          });

          if (currentRequestId === requestIdRef.current) {
            setProjectedSize(result.value);
            setIsCalculating(false);
          }
        } catch (error) {
          if (currentRequestId === requestIdRef.current) {
            console.error("Error calculating projected audience size:", error);
            setIsError(true);
            setIsCalculating(false);
          }
        }
      }, debounceMs);

      return () => {
        clearTimeout(timeoutId);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deltaKey, dataSourceId, canProject, actionName, debounceMs]
  );

  return { projectedSize, isCalculating, isError };
}

// MARK: pure functions

function applyDeltaToAudience(
  audience: Audience | undefined,
  actionName: ActionName,
  delta: ActionDelta
): Partial<Audience> {
  const base = { ...audience };

  switch (actionName) {
    case "set_keywords": {
      const additions = keywordSuggestionToStrings(
        delta.additions as KeywordsSuggestion | undefined
      );
      const removals = new Set(
        keywordSuggestionToStrings(
          delta.removals as KeywordsSuggestion | undefined
        )
      );
      const current = base.keywords || [];
      base.keywords = [
        ...current.filter((k) => !removals.has(k)),
        ...additions,
      ];
      break;
    }
    case "set_predictors": {
      const additions = keywordSuggestionToStrings(
        delta.additions as KeywordsSuggestion | undefined
      );
      const removals = new Set(
        keywordSuggestionToStrings(
          delta.removals as KeywordsSuggestion | undefined
        )
      );
      const current = base.predictors || [];
      base.predictors = [
        ...current.filter((p) => !removals.has(p)),
        ...additions,
      ];
      break;
    }
    case "set_filters": {
      const additions = delta.additions as FiltersSuggestion | undefined;
      const removals = delta.removals as FiltersSuggestion | undefined;
      const current = { ...base.filters };

      if (additions) {
        for (const [key, values] of Object.entries(additions)) {
          const existing = current[key] || [];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          current[key] = [...existing, ...values] as any;
        }
      }

      if (removals) {
        for (const [key, values] of Object.entries(removals)) {
          const existing = current[key];
          if (!existing) continue;
          const removalSet = new Set(
            values.map((v) => (typeof v === "string" ? v : JSON.stringify(v)))
          );
          current[key] = existing.filter(
            (v) =>
              !removalSet.has(
                typeof v === "string" ? v : JSON.stringify(v)
              )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ) as any;
        }
      }

      base.filters = current;
      break;
    }
    default:
      break;
  }

  return base;
}

function keywordSuggestionToStrings(
  suggestion: KeywordsSuggestion | undefined
): string[] {
  if (!suggestion) return [];
  return suggestion.map((kw) => (typeof kw === "string" ? kw : kw.value));
}
