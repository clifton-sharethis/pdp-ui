import { useQuery } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

export function usePublicTaxonomy(taxonomyId?: string) {
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const publicTaxonomy = taxonomyId
    ? publicTaxonomiesQuery.data?.find(
        (taxonomy) => taxonomy._id === taxonomyId
      )
    : undefined;

  const isPublicTaxonomy = !!publicTaxonomy;

  return {
    publicTaxonomy,
    isPublicTaxonomy,
    isLoading: publicTaxonomiesQuery.isLoading,
  };
}