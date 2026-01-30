import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { API } from "@/lib/services/api";

import { useCurrentConversation } from "./useCurrentConversation";

export default function useAudienceSize() {
  const { data: conversation } = useCurrentConversation();

  const conversationId = conversation?._id;

  const {
    data: size,
    isError: isSizeError,
    isFetched: isSizeFetched,
  } = useQuery({
    queryKey: [
      "audienceSize",
      conversationId,
      // Update scale whenever conversation updates keywords
      conversation?.history?.reduce(
        (acc, cur) =>
          cur.keywordsDiff &&
          (cur.keywordsDiff.added.length > 0 ||
            cur.keywordsDiff.removed.length > 0)
            ? acc + 1
            : acc,
        0 as number
      ) || 0,
    ],
    queryFn: () => API.getScale(conversationId!),
    enabled: !!conversationId && !!conversation?.history?.length,
  });

  useEffect(() => {
    if (isSizeError) {
      toast.error(
        "There was an issue fetching the audience size. Please reload the page or contact support."
      );
    }
  }, [isSizeError]);

  return { size, isSizeLoading: !isSizeFetched, isSizeError };
}
