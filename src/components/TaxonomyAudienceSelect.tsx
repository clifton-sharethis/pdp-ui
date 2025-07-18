import React, { useMemo } from "react";

import {
  buildHierarchyPath,
  sortNodesHierarchically,
} from "@/lib/taxonomyUtils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

import Select from "./Select";

const TaxonomyAudienceSelect: React.FC = () => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();

  const currentTaxonomy = useMemo(
    () => taxonomiesQuery?.data?.items?.[0],
    [taxonomiesQuery?.data?.items]
  );

  const folderOptions = useMemo(() => {
    if (!currentTaxonomy?.nodes) return [];

    const nodes = Object.values(currentTaxonomy.nodes);
    const folderNodes = nodes.filter((node) => node.type === "folder");
    const sortedNodes = sortNodesHierarchically(folderNodes);

    return [
      { value: 0, label: "Root" },
      ...sortedNodes.map((node) => ({
        value: node.id,
        label: buildHierarchyPath(node, currentTaxonomy.nodes),
      })),
    ];
  }, [currentTaxonomy?.nodes]);

  return (
    <Select
      value={folderOptions.find((option) => option.value === 0)}
      onChange={(option: { value: number; label: string } | null) =>
        console.log(option)
      }
      options={folderOptions}
      placeholder="Taxonomy..."
      isClearable={false}
    />
  );
};

export default TaxonomyAudienceSelect;
