import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

import { useCurrentConversation } from "./useCurrentConversation";

export function useIsCurrentAudiencePublicTaxonomy() {
  const { data: conversation } = useCurrentConversation();

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const isPublicTaxonomyConversation = conversation?.taxonomy?._id
    ? publicTaxonomiesQuery.data?.some(
        (taxonomy) => taxonomy._id === conversation.taxonomy?._id
      )
    : false;

  return {
    isPublicTaxonomy: isPublicTaxonomyConversation,
    isLoading: publicTaxonomiesQuery.isLoading,
  };
}
