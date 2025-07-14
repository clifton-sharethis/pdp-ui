import { useMemo } from "react";

import useCrudQuery from "@/hooks/useCrudQuery";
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

  return useMemo(() => {
    return query.data?.items.find((taxonomy) => taxonomy._id === taxonomyId);
  }, [query.data?.items, taxonomyId]);
}
