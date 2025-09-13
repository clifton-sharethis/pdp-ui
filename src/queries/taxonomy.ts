import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import useCrudQuery from "@/hooks/useCrudQuery";
import { API } from "@/lib/services/api";
import { Taxonomy } from "@/models/Taxonomy";

export function useTaxonomiesQuery() {
  const defaultValues = {
    sortBy: { key: "updatedAt", direction: "desc" as const },
    page: 1,
  };

  return useCrudQuery<Taxonomy>("taxonomies", defaultValues);
}

export function useTaxonomyById(taxonomyId: string) {
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
    enabled: !!taxonomyId,
  });

  const { data: customTaxonomy } = useQuery({
    queryKey: ["taxonomy", taxonomyId],
    queryFn: () => API.getTaxonomy(taxonomyId),
    enabled: !!taxonomyId,
  });

  return useMemo(() => {
    // First try to find in custom taxonomies
    if (customTaxonomy) {
      return customTaxonomy;
    }

    // If not found, try public taxonomies
    const publicTaxonomy = publicTaxonomiesQuery.data?.find(
      (taxonomy) => taxonomy._id === taxonomyId
    );
    if (publicTaxonomy) {
      return publicTaxonomy;
    }

    return customTaxonomy;
  }, [publicTaxonomiesQuery.data, customTaxonomy, taxonomyId]);
}
