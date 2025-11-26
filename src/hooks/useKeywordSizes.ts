import { useEffect, useRef, useState } from "react";

import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import { API } from "@/lib/services/api";

/**
 * Hook to fetch and cache keyword sizes for a given list of keywords.
 * Maintains a persistent cache across renders to avoid redundant API calls.
 *
 * @param keywords - Array of keywords to fetch sizes for
 * @returns Object containing keyword sizes map and loading state
 */
export const useKeywordSizes = (keywords: string[]) => {
  const keywordSizesCacheRef = useRef<Record<string, number>>({});
  const { data: conversation } = useCurrentConversation();

  const [keywordSizes, setKeywordSizes] = useState<Record<string, number>>({});
  const [loadingSizes, setLoadingSizes] = useState(false);

  useEffect(
    function fetchKeywordSizes() {
      if (!conversation?._id) {
        return;
      }

      const uniqueKeywords = Array.from(new Set(keywords));

      if (uniqueKeywords.length === 0) {
        return;
      }

      const keywordsToFetch = uniqueKeywords.filter(
        (keyword) => !(keyword in keywordSizesCacheRef.current)
      );

      if (keywordsToFetch.length === 0) {
        const cachedSizes: Record<string, number> = {};
        uniqueKeywords.forEach((keyword) => {
          if (keyword in keywordSizesCacheRef.current) {
            cachedSizes[keyword] = keywordSizesCacheRef.current[keyword];
          }
        });
        setKeywordSizes(cachedSizes);
        return;
      }

      setLoadingSizes(true);
      API.getKeywordSizes(conversation._id, keywordsToFetch)
        .then((response) => {
          Object.entries(response.sizes).forEach(([keyword, size]) => {
            keywordSizesCacheRef.current[keyword] = size;
          });

          const allSizes: Record<string, number> = {};
          uniqueKeywords.forEach((keyword) => {
            if (keyword in keywordSizesCacheRef.current) {
              allSizes[keyword] = keywordSizesCacheRef.current[keyword];
            }
          });
          setKeywordSizes(allSizes);
        })
        .catch((error) => {
          console.error("Failed to fetch keyword sizes:", error);
        })
        .finally(() => {
          setLoadingSizes(false);
        });
    },
    [conversation?._id, keywords]
  );

  return { keywordSizes, loadingSizes };
};
