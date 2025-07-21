import React, { useMemo } from "react";

import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

import Select from "./Select";

const TaxonomyAudienceSelect: React.FC = () => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();

  const currentTaxonomy = useMemo(
    () => taxonomiesQuery?.data?.items?.[0],
    [taxonomiesQuery?.data?.items]
  );

  const leafOptions = useMemo(() => {
    if (!currentTaxonomy?.nodes) return [];

    const nodes = Object.values(currentTaxonomy.nodes);

    const leafNodes = nodes.filter((node) => node.type === "conversation");
    const leafOptions = leafNodes.map((node) => ({
      value: node.id,
      label: buildHierarchyPath(node, currentTaxonomy.nodes),
    }));
    leafOptions.sort((a, b) => a.label.localeCompare(b.label));

    return leafOptions;
  }, [currentTaxonomy?.nodes]);

  return (
    <Select
      menu={{ width: "500px" }}
      value={leafOptions.find((option) => option.value === 0)}
      onChange={(option: { value: number; label: string } | null) =>
        console.log(option)
      }
      options={leafOptions}
      placeholder="Taxonomy..."
      isClearable={false}
    />
  );
};

export default TaxonomyAudienceSelect;
