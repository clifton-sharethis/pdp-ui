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

interface TaxonomyNodeSelectorProps
  extends Omit<
    PopoverMenuPanelProps,
    "trigger" | "options" | "value" | "onChange" | "search" | "onSearchChange"
  > {
  value?: SelectedTaxonomyNode | null;
  onChange?: (value: SelectedTaxonomyNode | null) => void;
}

const TaxonomyNodeSelector: React.FC<TaxonomyNodeSelectorProps> = ({
  value,
  onChange,
  ...popoverProps
}) => {
  const { query: taxonomiesQuery } = useTaxonomiesQuery();

  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<string>();
  const [taxonomySearch, setTaxonomySearch] = useState<string>("");
  const [nodeSearch, setNodeSearch] = useState<string>("");
  const [pendingSelection, setPendingSelection] =
    useState<SelectedTaxonomyNode | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const taxonomies = useMemo(() => {
    return taxonomiesQuery?.data?.items || [];
  }, [taxonomiesQuery?.data?.items]);

  const selectedNodeData = useMemo(() => {
    if (!value) return null;

    const taxonomy = taxonomies.find((t) => t._id === value.taxonomyId);
    if (!taxonomy) return null;

    const node = Object.values(taxonomy.nodes || {}).find(
      (n) => n.id === value.nodeId
    );
    if (!node) return null;

    return {
      taxonomyId: value.taxonomyId,
      taxonomyName: taxonomy.name,
      taxonomyData: taxonomy,
      nodeId: value.nodeId,
      nodePath: buildHierarchyPath(node, taxonomy.nodes),
      nodeData: {
        name: node.name,
        type: node.type,
        id: node.id,
        parentId: node.parentId,
        conversationId: node.conversationId,
      },
      fullNode: node,
    };
  }, [value, taxonomies]);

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
          count: leafNodes.find((node) => node.id === pendingSelection?.nodeId)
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
                          pendingSelection?.nodeId === node.id ||
                          value?.nodeId === node.id;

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
                              setPendingSelection({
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
  }, [taxonomies, taxonomySearch, nodeSearch, pendingSelection, value]);

  useEffect(
    function refreshSelectedTaxonomy() {
      if (value) {
        const taxonomy = taxonomies.find((t) => t._id === value.taxonomyId);
        if (taxonomy) {
          setSelectedTaxonomyId(taxonomy._id);
        }
      } else {
        setSelectedTaxonomyId(undefined);
      }
    },
    [value, taxonomies]
  );

  const handleClear = (taxonomyId: string) => {
    if (value) {
      const taxonomy = taxonomies.find((t) => t._id === taxonomyId);
      if (taxonomy && taxonomy._id === value.taxonomyId) {
        onChange?.(null);
      }
    }
    setSelectedTaxonomyId(undefined);
  };

  const handleSubmit = () => {
    if (pendingSelection) {
      onChange?.(pendingSelection);
      setPendingSelection(null);
      setSelectedTaxonomyId(undefined);
      setIsOpen(false);
    }
  };

  const handleCancel = () => {
    setPendingSelection(null);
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
        if (open) {
          if (value) {
            setPendingSelection(value);
            const taxonomy = taxonomies.find((t) => t._id === value.taxonomyId);
            if (taxonomy) {
              setSelectedTaxonomyId(taxonomy._id);
            }
          }
        } else {
          setPendingSelection(null);
          setSelectedTaxonomyId(undefined);
        }
      }}
      trigger={
        <div className="flex items-center cursor-pointer flex-1 min-w-0 overflow-hidden">
          <span
            className={cn(
              "block truncate border-r border-solid border-neutral-400 mr-2 pr-2 py-1 flex-1 min-w-0",
              selectedNodeData ? "hover:text-neutral-100" : "text-neutral-300"
            )}
          >
            {selectedNodeData ? selectedNodeData.nodePath : "Taxonomy..."}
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
      submitDisabled={!pendingSelection}
      options={taxonomyOptions}
    />
  );
};

export default TaxonomyNodeSelector;
