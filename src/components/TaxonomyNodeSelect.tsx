import React, { useMemo, useEffect, useState } from "react";

import Select from "@/components/Select";
import { API } from "@/lib/services/api";
import { buildHierarchyPath, flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { cn } from "@/lib/utils";
import { TreeNode } from "@/models/Taxonomy";

interface TaxonomyNodeSelectProps {
  className?: string;
  taxonomyId?: string;
  nodeType: "folder" | "conversation";
  value?: number;
  onChange?: (nodeId: number) => void;
  placeholder?: string;
  includeRoot?: boolean;
  excludeNodeId?: number;
}

const TaxonomyNodeSelect: React.FC<TaxonomyNodeSelectProps> = ({
  className,
  taxonomyId,
  nodeType,
  value = 0,
  onChange,
  placeholder = "Select an item...",
  includeRoot = true,
  excludeNodeId,
}) => {
  const [treeNodes, setTreeNodes] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!taxonomyId) {
      setTreeNodes([]);
      return;
    }

    const fetchTree = async () => {
      setLoading(true);
      try {
        const tree = await API.getTaxonomyTree(taxonomyId);
        setTreeNodes(tree);
      } catch (error) {
        console.error("Failed to fetch taxonomy tree:", error);
        setTreeNodes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTree();
  }, [taxonomyId]);

  const options = useMemo(() => {
    if (!treeNodes.length) return [];

    const { nodes: flatNodes, orderedNodes } = flattenTreeToNodes(treeNodes);
    let folderNodes = orderedNodes.filter((node) => node.type === nodeType);

    if (excludeNodeId !== undefined) {
      folderNodes = folderNodes.filter((node) => node.id !== excludeNodeId);
    }

    const options = folderNodes.map((node) => ({
      value: node.id,
      label: buildHierarchyPath(node, flatNodes),
    }));

    return includeRoot && (folderNodes.length > 0 || orderedNodes.length > 0)
      ? [{ value: 0, label: "No parent - top level" }, ...options]
      : options;
  }, [treeNodes, nodeType, includeRoot, excludeNodeId]);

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
      placeholder={loading ? "Loading..." : placeholder}
      isClearable
      isDisabled={loading}
    />
  );
};

export default TaxonomyNodeSelect;
