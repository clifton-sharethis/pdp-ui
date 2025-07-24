import { ChevronDownIcon } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";

import PopoverMenuPanel, {
  PopoverMenuPanelProps,
} from "@/components/PopoverMenuPanel";
import SearchableContainer from "@/components/SearchableContainer";
import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import { cn } from "@/lib/utils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

export interface SelectedTaxonomyNode {
  taxonomyId: string | null;
  nodeId: number | null;
}

interface TaxonomyNodePickerProps
  extends Omit<
    PopoverMenuPanelProps,
    "trigger" | "options" | "value" | "onChange" | "search" | "onSearchChange"
  > {
  onPick?: (value: SelectedTaxonomyNode | null) => void;
}

const TaxonomyNodePicker: React.FC<TaxonomyNodePickerProps> = ({
  onPick,
  ...popoverProps
}) => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();

  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<string>();
  const [taxonomySearch, setTaxonomySearch] = useState<string>("");
  const [nodeSearch, setNodeSearch] = useState<string>("");
  const [selectedNode, setSelectedNode] = useState<SelectedTaxonomyNode | null>(
    null
  );
  const [isOpen, setIsOpen] = useState(false);

  const taxonomies = useMemo(() => {
    return taxonomiesQuery?.data?.items || [];
  }, [taxonomiesQuery?.data?.items]);


  const taxonomyOptions = useMemo(() => {
    return taxonomies
      .filter((taxonomy) =>
        taxonomy.name.toLowerCase().includes(taxonomySearch.toLowerCase())
      )
      .map((taxonomy) => {
        const nodes = Object.values(taxonomy.nodes || {});
        const leafNodes = nodes.filter((node) => node.type === "conversation");

        return {
          label: taxonomy.name,
          value: taxonomy._id,
          disabled: leafNodes.length === 0,
          count:
            selectedNode?.taxonomyId === taxonomy._id &&
            leafNodes.find((node) => node.id === selectedNode?.nodeId)
              ? 1
              : 0,
          render: () => {
            return (
              <SearchableContainer
                contentClassName="p-3 overflow-auto"
                inputClassName="py-8 sm:py-6"
                search={nodeSearch}
                onSearchChange={setNodeSearch}
                searchPlaceholder="Search nodes..."
                noContentMessage="No nodes found"
                renderContent={(search) => {
                  const filteredNodes = leafNodes.filter((node) => {
                    const nodePath = buildHierarchyPath(node, taxonomy.nodes);
                    return nodePath
                      .toLowerCase()
                      .includes(search.toLowerCase());
                  });

                  if (filteredNodes.length === 0) {
                    return null;
                  }

                  return (
                    <div className="w-full space-y-1">
                      {filteredNodes.map((node) => {
                        const nodePath = buildHierarchyPath(
                          node,
                          taxonomy.nodes
                        );

                        const isSelected =
                          selectedNode?.taxonomyId === taxonomy._id &&
                          selectedNode?.nodeId === node.id;

                        return (
                          <button
                            className={cn(
                              "w-full text-left p-2 px-3 rounded-md text-sm transition-colors",
                              isSelected
                                ? "bg-royal text-white"
                                : "hover:bg-neutral-500 hover:text-neutral-100"
                            )}
                            key={node.id}
                            onClick={() => {
                              setSelectedNode({
                                taxonomyId: taxonomy._id || null,
                                nodeId: node.id || null,
                              });
                            }}
                          >
                            <div>{nodePath}</div>
                          </button>
                        );
                      })}
                    </div>
                  );
                }}
              />
            );
          },
        };
      });
  }, [taxonomies, taxonomySearch, nodeSearch, selectedNode]);


  const handleClear = (taxonomyId: string) => {
    setSelectedTaxonomyId(undefined);
  };

  const handleSubmit = () => {
    if (selectedNode) {
      onPick?.(selectedNode);
      setSelectedNode(null);
      setSelectedTaxonomyId(undefined);
      setIsOpen(false);
    }
  };

  const handleCancel = () => {
    setSelectedNode(null);
    setSelectedTaxonomyId(undefined);
    setIsOpen(false);
  };

  return (
    <PopoverMenuPanel
      className="h-full sm:h-96"
      renderAreaClassName="p-0 sm:w-96"
      {...popoverProps}
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) {
          setSelectedNode(null);
          setSelectedTaxonomyId(undefined);
        }
      }}
      trigger={
        <div className="flex items-center cursor-pointer flex-1 min-w-0 overflow-hidden">
          <span
            className="block truncate border-r border-solid border-neutral-400 mr-2 pr-2 py-1 flex-1 min-w-0 text-neutral-300"
          >
            Taxonomy...
          </span>
          <ChevronDownIcon
            size={20}
            className="text-neutral-400 flex-shrink-0"
          />
        </div>
      }
      searchPlaceholder="Search taxonomies..."
      search={taxonomySearch}
      onSearchChange={setTaxonomySearch}
      value={selectedTaxonomyId}
      onChange={setSelectedTaxonomyId}
      onClear={handleClear}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
      submitDisabled={!selectedNode}
      options={taxonomyOptions}
    />
  );
};

export default TaxonomyNodePicker;
