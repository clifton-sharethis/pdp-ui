import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";

import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";
import { getKeywordSizesQueryKey } from "@/queries/conversation";

interface UseKeywordSizesOptions {
  /**
   * Whether to show toast error messages
   * @default true
   */
  showToast?: boolean;
  /**
   * Whether to require conversation to be loaded
   * @default true
   */
  requireConversation?: boolean;
}

/**
 * Hook to fetch and cache keyword sizes for a given list of keywords.
 *
 * @param keywords - Array of keywords to fetch sizes for
 * @param options - Optional configuration for the hook
 * @returns Object containing keyword sizes map, loading state, and error state
 */
export const useKeywordSizes = (
  keywords: string[],
  options?: UseKeywordSizesOptions
) => {
  const { showToast = true, requireConversation = true } = options || {};
  const queryClient = useQueryClient();
  const { data: conversation } = useCurrentConversation();

  const uniqueKeywords = useMemo(
    () => Array.from(new Set(keywords)).sort(),
    [keywords]
  );

  const conversationId = conversation?._id;

  const {
    data: keywordSizesData,
    isError,
    isLoading,
  } = useQuery({
    queryKey: getKeywordSizesQueryKey(conversationId!),
    queryFn: () => API.getKeywordSizes(conversationId!, uniqueKeywords),
    enabled: requireConversation
      ? !!conversationId && uniqueKeywords.length > 0
      : uniqueKeywords.length > 0,
  });

  useEffect(
    function showToastOnError() {
      if (isError && showToast) {
        toast.error(
          "There was an issue fetching keyword sizes. Please reload the page or contact support."
        );
      }
    },
    [isError, showToast]
  );

  const prevKeywordsRef = useRef(uniqueKeywords);
  useEffect(
    function invalidateOnKeywordChange() {
      if (prevKeywordsRef.current === uniqueKeywords) return;
      prevKeywordsRef.current = uniqueKeywords;

      if (conversationId) {
        queryClient.invalidateQueries({
          queryKey: getKeywordSizesQueryKey(conversationId),
        });
      }
    },
    [uniqueKeywords, conversationId, queryClient]
  );

  const keywordSizes = keywordSizesData?.sizes || {};
  const loadingSizes = isLoading;

  return { keywordSizes, loadingSizes, isError };
};
