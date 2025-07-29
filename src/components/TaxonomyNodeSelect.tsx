import React, { useMemo } from "react";

import Select from "@/components/Select";
import {
  buildHierarchyPath,
  sortNodesHierarchically,
} from "@/lib/taxonomyUtils";
import { cn } from "@/lib/utils";
import { Taxonomy } from "@/models/Taxonomy";

interface TaxonomyNodeSelectProps {
  className?: string;
  taxonomy?: Taxonomy;
  nodeType: "folder" | "conversation";
  value?: number;
  onChange?: (nodeId: number) => void;
  placeholder?: string;
  includeRoot?: boolean;
}

const TaxonomyNodeSelect: React.FC<TaxonomyNodeSelectProps> = ({
  className,
  taxonomy,
  nodeType,
  value = 0,
  onChange,
  placeholder = "Select a node...",
  includeRoot = true,
}) => {
  const options = useMemo(() => {
    if (!taxonomy?.nodes) return [];

    const nodes = Object.values(taxonomy.nodes);
    const folderNodes = nodes.filter((node) => node.type === nodeType);
    const sortedNodes = sortNodesHierarchically(folderNodes);

    const options = sortedNodes.map((node) => ({
      value: node.id,
      label: buildHierarchyPath(node, taxonomy.nodes),
    }));

    return includeRoot
      ? [{ value: 0, label: "No parent - top level" }, ...options]
      : options;
  }, [taxonomy?.nodes, nodeType, includeRoot]);

  const selectedOption = options.find((option) => option.value === value);

  const handleChange = (option: { value: number; label: string } | null) => {
    onChange?.(option?.value || 0);
  };

  return (
    <Select
      className={cn("border border-neutral-300 !rounded-md text-sm", className)}
      value={selectedOption}
      onChange={handleChange}
      options={options}
      placeholder={placeholder}
      isClearable
    />
  );
};

export default TaxonomyNodeSelect;
