import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";

interface UseDebouncedScaleOptions {
  /**
   * Debounce delay in milliseconds
   * @default 300
   */
  debounceMs?: number;
  /**
   * Whether to show toast error messages
   * @default false
   */
  showToast?: boolean;
}

export default function useDebouncedScale(
  conversation: Conversation | undefined,
  selectedTopics: string[],
  options?: UseDebouncedScaleOptions
) {
  const { debounceMs = 300, showToast = false } = options || {};

  // MARK: resources
  const requestIdRef = useRef(0);
  const conversationRef = useRef(conversation);
  conversationRef.current = conversation;

  // MARK: state
  const [finalSize, setFinalSize] = useState<number>(0);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isError, setIsError] = useState(false);

  // MARK: memos
  const topicsKey = selectedTopics.join(",");
  const dataSourceId = conversation?.dataSource?._id;

  // MARK: effects
  useEffect(
    function calculateSizeDebounced() {
      if (!topicsKey || !dataSourceId) {
        setFinalSize(0);
        setIsCalculating(false);
        return;
      }

      setIsCalculating(true);
      setIsError(false);

      const currentRequestId = ++requestIdRef.current;
      const topics = topicsKey.split(",");

      const timeoutId = setTimeout(async () => {
        try {
          const conv = conversationRef.current;
          const mergedAudience = {
            ...conv?.audience,
            keywords: [
              ...(conv?.audience?.keywords || []),
              ...topics,
            ],
          };

          const result = await API.calculateScale({
            audience: mergedAudience,
            data_source: dataSourceId,
          });

          if (currentRequestId === requestIdRef.current) {
            setFinalSize(result.value);
            setIsCalculating(false);
          }
        } catch (error) {
          if (currentRequestId === requestIdRef.current) {
            console.error("Error calculating scale:", error);
            setIsError(true);
            setIsCalculating(false);

            if (showToast) {
              toast.error("Failed to calculate audience size.");
            }
          }
        }
      }, debounceMs);

      return () => {
        clearTimeout(timeoutId);
      };
    },
    [
      topicsKey,
      dataSourceId,
      debounceMs,
      showToast,
    ]
  );

  return { finalSize, isCalculating, isError };
}
