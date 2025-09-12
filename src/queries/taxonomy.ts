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
  const { query } = useCrudQuery<Taxonomy>("taxonomies");
  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
    enabled: !!taxonomyId,
  });

  return useMemo(() => {
    // First try to find in custom taxonomies
    const customTaxonomy = query.data?.items.find(
      (taxonomy) => taxonomy._id === taxonomyId
    );
    if (customTaxonomy) {
      return customTaxonomy;
    }

    // If not found, try public taxonomies
    return publicTaxonomiesQuery.data?.find(
      (taxonomy) => taxonomy._id === taxonomyId
    );
  }, [query.data?.items, publicTaxonomiesQuery.data, taxonomyId]);
}
