import { useParams, useLocation } from "react-router";

import {
  useConversationQuery,
  useTaxonomyConversationQuery,
} from "@/queries/conversation";

export function useCurrentConversation() {
  const params = useParams();
  const pathname = useLocation().pathname;

  const conversationId = params.id as string;
  const taxonomyId = params.id as string;
  const audienceId = params.audienceId as string;

  const isTaxonomyRoute = pathname.includes("/taxonomy-management/");

  const regularConversationQuery = useConversationQuery(
    conversationId,
    !isTaxonomyRoute
  );
  const taxonomyConversationQuery = useTaxonomyConversationQuery(
    taxonomyId,
    audienceId
  );

  return isTaxonomyRoute ? taxonomyConversationQuery : regularConversationQuery;
}
