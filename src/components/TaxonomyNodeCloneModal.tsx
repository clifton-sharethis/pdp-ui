import { SlidersHorizontal } from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";

import { API } from "@/lib/services/api";
import { buildHierarchyPath, flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";
import { useTaxonomiesQuery } from "@/queries/taxonomy";

import Modal, { ModalProps } from "./Modal";
import TaxonomyNodeSelect from "./TaxonomyNodeSelect";
import TaxonomySelect from "./TaxonomySelect";
import Button from "./ui/ShadcnButton";

interface TaxonomyNodeCloneModalProps extends Omit<ModalProps, "children"> {
  sourceNodeId: string;
  sourceTaxonomyId: string;
  onSuccess?: (clonedNode: TaxonomyNode) => void;
}

const TaxonomyNodeCloneModal: React.FC<TaxonomyNodeCloneModalProps> = ({
  sourceNodeId,
  sourceTaxonomyId,
  onSuccess,
  onOpenChange,
  ...props
}) => {
  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<string>("");
  const [selectedParentId, setSelectedParentId] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [audienceNames, setAudienceNames] = useState<Record<string, string>>(
    {}
  );
  const [sourceTreeNodes, setSourceTreeNodes] = useState<TreeNode[]>([]);

  useEffect(() => {
    const fetchSourceTree = async () => {
      try {
        const tree = await API.getTaxonomyTree(sourceTaxonomyId);
        setSourceTreeNodes(tree);
      } catch (error) {
        console.error("Failed to fetch source taxonomy tree:", error);
        setSourceTreeNodes([]);
      }
    };

    if (sourceTaxonomyId) {
      fetchSourceTree();
    }
  }, [sourceTaxonomyId]);

  const sourceAudiences = useMemo(() => {
    if (!sourceTreeNodes.length) return [];

    const { orderedNodes } = flattenTreeToNodes(sourceTreeNodes);

    const sourceNode = orderedNodes.find(
      (node) => node.id.toString() === sourceNodeId
    );

    if (!sourceNode) return [];

    if (sourceNode.type === "conversation") {
      return [sourceNode];
    } else if (sourceNode.type === "folder") {
      const getAllConversationChildren = (parentId: number): TaxonomyNode[] => {
        const children = orderedNodes.filter(
          (node) => node.parentId === parentId
        );

        const conversations: TaxonomyNode[] = [];

        for (const child of children) {
          if (child.type === "conversation") {
            conversations.push(child);
          } else if (child.type === "folder") {
            conversations.push(...getAllConversationChildren(child.id));
          }
        }

        return conversations;
      };

      return getAllConversationChildren(sourceNode.id);
    }

    return [];
  }, [sourceTreeNodes, sourceNodeId]);

  useEffect(() => {
    if (props.open) {
      setSelectedTaxonomyId("");
      setSelectedParentId(0);
      const initialNames: Record<string, string> = {};
      sourceAudiences.forEach((audience) => {
        initialNames[audience.id.toString()] = audience.name;
      });
      setAudienceNames(initialNames);
    }
  }, [props.open, sourceAudiences]);

  useEffect(() => {
    setSelectedParentId(0);
  }, [selectedTaxonomyId]);

  const handleClone = async () => {
    if (!selectedTaxonomyId) {
      return;
    }

    try {
      setIsLoading(true);
      const clonedNode = await API.cloneTaxonomyNode({
        inputNodeId: sourceNodeId,
        inputTaxonomyId: sourceTaxonomyId,
        outputParentId: selectedParentId.toString(),
        outputTaxonomyId: selectedTaxonomyId,
        audienceNames,
      });

      onSuccess?.(clonedNode);
      onOpenChange?.(false);
    } catch (error) {
      console.error("Failed to clone taxonomy node:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onOpenChange?.(false);
  };

  const canClone = selectedTaxonomyId && !isLoading;

  return (
    <Modal
      wrapperClassName="max-w-3xl"
      contentClassName="flex flex-col gap-4"
      title="Clone Taxonomy Node"
      description="Select the destination taxonomy and parent folder for the cloned node"
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button
            variant="outline"
            className="border-none"
            onClick={handleCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleClone}
            disabled={!canClone}
            loading={isLoading}
          >
            Clone
          </Button>
        </>
      }
      {...props}
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">
            Destination Taxonomy
          </label>
          <TaxonomySelect
            value={selectedTaxonomyId}
            onChange={setSelectedTaxonomyId}
            placeholder="Select a taxonomy..."
          />
        </div>

        {selectedTaxonomyId && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900">
              Clone to Folder
            </label>
            <TaxonomyNodeSelect
              key={`${selectedTaxonomyId}-${selectedParentId}`} // Force re-render when taxonomy or parent changes
              taxonomyId={selectedTaxonomyId}
              nodeType="folder"
              value={selectedParentId}
              onChange={setSelectedParentId}
              placeholder="Select a parent folder..."
              includeRoot={true}
            />
          </div>
        )}

        {sourceAudiences.length > 0 ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900">
              Audiences ({sourceAudiences.length})
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto border border-gray-200 rounded-md p-3 bg-gray-50">
              {sourceAudiences.map((audience) => {
                const { nodes: flatNodes } =
                  flattenTreeToNodes(sourceTreeNodes);
                const folderPath = buildHierarchyPath(audience, flatNodes)
                  .split(" > ")
                  .slice(0, -1) // Remove the audience name itself
                  .join(" > ");

                return (
                  <div
                    key={audience.id}
                    className="flex items-center gap-2 bg-white p-2 rounded border"
                  >
                    <SlidersHorizontal
                      size={16}
                      className="text-neutral-200 flex-shrink-0"
                    />
                    {folderPath && (
                      <span className="text-sm text-gray-500 flex-shrink-0">
                        {folderPath} &gt;
                      </span>
                    )}
                    <input
                      type="text"
                      value={
                        audienceNames[audience.id.toString()] || audience.name
                      }
                      onChange={(e) =>
                        setAudienceNames((prev) => ({
                          ...prev,
                          [audience.id.toString()]: e.target.value,
                        }))
                      }
                      className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Audience name"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900">
              Audiences (0)
            </label>
            <div className="border border-gray-200 rounded-md bg-gray-50 p-3">
              <div className="text-sm text-gray-500 italic">
                No audiences found in this node
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default TaxonomyNodeCloneModal;
