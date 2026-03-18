import { useQuery } from "@tanstack/react-query";
import { Network } from "lucide-react";
import React, { useMemo, useState } from "react";

import PopoverMenuPanel, {
  PopoverMenuPanelProps,
} from "@/components/PopoverMenuPanel";
import SearchableContainer from "@/components/SearchableContainer";
import { API } from "@/lib/services/api";
import { buildHierarchyPath } from "@/lib/taxonomyUtils";
import { cn } from "@/lib/utils";
import { useTaxonomiesQuery } from "@/queries/taxonomy";
import { ActionNameLabels } from "@/models/HistoryItem/Common";

import SimpleTooltip from "./SimpleTooltip";
import Button from "./ui/ShadcnButton";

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

  const publicTaxonomiesQuery = useQuery({
    queryKey: ["public-taxonomies"],
    queryFn: () => API.getPublicTaxonomies(),
  });

  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<string>();
  const [taxonomySearch, setTaxonomySearch] = useState<string>("");
  const [nodeSearch, setNodeSearch] = useState<string>("");
  const [selectedNode, setSelectedNode] = useState<SelectedTaxonomyNode | null>(
    null
  );
  const [isOpen, setIsOpen] = useState(false);

  const taxonomies = useMemo(() => {
    const organizationTaxonomies = taxonomiesQuery?.data?.items || [];
    const publicTaxonomies = publicTaxonomiesQuery?.data || [];
    return [...publicTaxonomies, ...organizationTaxonomies];
  }, [taxonomiesQuery?.data?.items, publicTaxonomiesQuery?.data]);

  const taxonomyOptions = useMemo(() => {
    return taxonomies
      .filter((taxonomy) =>
        taxonomy.name.toLowerCase().includes(taxonomySearch.toLowerCase())
      )
      .map((taxonomy) => {
        const nodes = Object.values(taxonomy.nodes || {}).filter(
          (node) => node.conversationId
        );

        return {
          label: taxonomy.name,
          value: taxonomy._id,
          disabled: nodes.length === 0,
          count:
            selectedNode?.taxonomyId === taxonomy._id &&
            nodes.find((node) => node.id === selectedNode?.nodeId)
              ? 1
              : 0,
          render: () => {
            return (
              <SearchableContainer
                contentClassName="p-3 overflow-auto"
                inputClassName="py-4 sm:py-3"
                search={nodeSearch}
                onSearchChange={setNodeSearch}
                searchPlaceholder="Search audiences..."
                noContentMessage="No nodes found"
                renderContent={(search) => {
                  const filteredNodes = nodes.filter((node) => {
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

  const handleClear = () => {
    setSelectedNode(null);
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
      emptyMessage="Select a taxonomy to see more"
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
        <div>
          <SimpleTooltip
            value={ActionNameLabels.clone_taxonomy_audience}
            side="bottom"
            asChild
          >
            <Button variant="default" size="icon" className="h-11 w-11">
              <Network size={18} />
            </Button>
          </SimpleTooltip>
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
