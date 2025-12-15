import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo } from "react";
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
 * Uses react-query for caching.
 *
 * **Note:** This hook uses a cache key based only on conversationId, not the keyword list.
 * This means callers must manually call the returned `invalidate()` function when keywords
 * change to trigger a refetch with the updated keyword list. Without manual invalidation,
 * the hook will return stale cached data that doesn't include newly added keywords.
 *
 * @param keywords - Array of keywords to fetch sizes for
 * @param options - Optional configuration for the hook
 * @returns Object containing keyword sizes map, loading state, error state, and invalidate function
 *
 * @example
 * ```tsx
 * const { keywordSizes, invalidate } = useKeywordSizes(keywords);
 *
 * const handleAddKeyword = (newKeyword) => {
 *   setKeywords([...keywords, newKeyword]);
 *   invalidate(); // Required: refetch sizes with new keyword list
 * };
 * ```
 */
export const useKeywordSizes = (
  keywords: string[],
  options?: UseKeywordSizesOptions
) => {
  const { showToast = true, requireConversation = true } = options || {};
  const { data: conversation } = useCurrentConversation();
  const queryClient = useQueryClient();

  const uniqueKeywords = useMemo(
    () => Array.from(new Set(keywords)).sort(),
    [keywords]
  );

  const conversationId = conversation?._id;

  const {
    data: keywordSizesData,
    isError,
    isFetched,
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

  const invalidate = useCallback(() => {
    if (conversationId) {
      queryClient.invalidateQueries({
        queryKey: getKeywordSizesQueryKey(conversationId),
      });
    }
  }, [conversationId, queryClient]);

  const keywordSizes = keywordSizesData?.sizes || {};
  const loadingSizes = !isFetched;

  return { keywordSizes, loadingSizes, isError, invalidate };
};
