import { useMemo } from "react";

import useInMemoryCrudQuery from "@/hooks/useInMemoryCrudQuery";
import { mockTaxonomies, mockTaxonomyDefinitions } from "@/mock-data/taxonomy";
import { Taxonomy, TaxonomyDefinition } from "@/models/Taxonomy";

export function useTaxonomiesQuery() {
  const defaultValues = {
    sortBy: { key: "updated_at", direction: "desc" as const },
    page: 1,
  };

  return useInMemoryCrudQuery<Taxonomy>(mockTaxonomies, defaultValues, {
    queryKey: ["taxonomies"],
  });
}

export function useTaxonomyDefinitionsQuery(taxonomyId: string) {
  const filteredDefinitions = useMemo(() => {
    return mockTaxonomyDefinitions.filter(
      (def) => def.taxonomy_id === taxonomyId
    );
  }, [taxonomyId]);

  const defaultValues = {
    sortBy: { key: "updated_at", direction: "desc" as const },
    page: 1,
  };

  return useInMemoryCrudQuery<TaxonomyDefinition>(
    filteredDefinitions,
    defaultValues,
    {
      queryKey: ["taxonomy-definitions", taxonomyId],
    }
  );
}

export function useTaxonomyById(taxonomyId: string) {
  return useMemo(() => {
    return mockTaxonomies.find((taxonomy) => taxonomy._id === taxonomyId);
  }, [taxonomyId]);
}
