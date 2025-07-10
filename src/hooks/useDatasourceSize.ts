import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import { API } from "@/lib/services/api";
import { useConversationQuery } from "@/queries/conversation";
import { useUserStore } from "@/stores/use-user-store";

export default function useDatasourceSize() {
  const params = useParams();
  const conversationId = params.id as string;

  const { _id: userId, currentOrganization } = useUserStore();
  const { data: conversation } = useConversationQuery(conversationId);

  const {
    data: size,
    isError: isSizeError,
    isFetched: isSizeFetched,
  } = useQuery({
    // TODO: query keys should be reviewed
    queryKey: [
      "organizations",
      "current",
      userId,
      currentOrganization?._id,
      "datasource",
      "size",
    ],
    queryFn: () =>
      API.getDatasourceSize(
        currentOrganization!._id,
        conversation!.dataSource!._id!
      ),
    enabled:
      !!conversationId &&
      !!conversation?.history.length &&
      !!conversation!.dataSource!._id &&
      !!currentOrganization!._id,
  });

  useEffect(() => {
    if (isSizeError) {
      toast.error(
        "There was an issue fetching the audience size. Please reload the page or contact support."
      );
    }
  }, [isSizeError]);

  return { size, isSizeError, isSizeLoading: !isSizeFetched };
}
