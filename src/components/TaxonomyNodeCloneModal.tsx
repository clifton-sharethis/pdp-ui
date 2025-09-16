import React, { useState, useEffect, useMemo } from "react";

import { API } from "@/lib/services/api";
import { flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { TaxonomyNode, TreeNode } from "@/models/Taxonomy";

import AudienceListPanel from "./AudienceListPanel";
import Modal, { ModalProps } from "./Modal";
import TaxonomyNodeSelect from "./TaxonomyNodeSelect";
import TaxonomySelect from "./TaxonomySelect";
import Button from "./ui/ShadcnButton";

interface TaxonomyNodeCloneModalProps extends Omit<ModalProps, "children"> {
  sourceNodeId: string;
  sourceTaxonomyId: string;
  sourceNodeType?: "folder" | "conversation";
  onSuccess?: (clonedNode: TaxonomyNode) => void;
}

const TaxonomyNodeCloneModal: React.FC<TaxonomyNodeCloneModalProps> = ({
  sourceNodeId,
  sourceTaxonomyId,
  sourceNodeType,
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

      const rename: Record<string, string> = {};
      Object.entries(audienceNames).forEach(([nodeId, name]) => {
        rename[nodeId] = name;
      });

      const clonedNode = await API.cloneTaxonomyNode({
        inputNodeId: sourceNodeId,
        inputTaxonomyId: sourceTaxonomyId,
        outputParentId: selectedParentId.toString(),
        outputTaxonomyId: selectedTaxonomyId,
        rename,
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
      title={`Clone ${sourceNodeType === "folder" ? "Taxonomy Folder" : "Taxonomy Audience"}`}
      description="Create a copy in another taxonomy"
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button variant="ghost" onClick={handleCancel} disabled={isLoading}>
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
            Clone from
          </label>
          <div className="grid grid-cols-2 gap-3">
            <TaxonomySelect
              value={sourceTaxonomyId}
              onChange={() => {}}
              placeholder="Source taxonomy"
              className="pointer-events-none bg-gray-100"
            />
            <TaxonomyNodeSelect
              taxonomyId={sourceTaxonomyId}
              nodeType={sourceNodeType || "conversation"}
              value={parseInt(sourceNodeId)}
              onChange={() => {}}
              placeholder="Source node"
              className="pointer-events-none bg-gray-100"
              includeRoot={false}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">Clone to</label>
          <div className="grid grid-cols-2 gap-3">
            <TaxonomySelect
              value={selectedTaxonomyId}
              onChange={setSelectedTaxonomyId}
              placeholder="Select a taxonomy..."
              hidePublicTaxonomies
            />
            <TaxonomyNodeSelect
              key={`${selectedTaxonomyId}-${selectedParentId}`} // Force re-render when taxonomy or parent changes
              taxonomyId={selectedTaxonomyId}
              nodeType="folder"
              value={selectedParentId}
              onChange={setSelectedParentId}
              placeholder="Select a parent folder..."
              includeRoot={false}
            />
          </div>
        </div>

        <AudienceListPanel
          audiences={sourceAudiences}
          nodesTree={sourceTreeNodes}
          editable
          audienceNames={audienceNames}
          onAudienceNameChange={(audienceId, name) =>
            setAudienceNames((prev) => ({
              ...prev,
              [audienceId]: name,
            }))
          }
        />
      </div>
    </Modal>
  );
};

export default TaxonomyNodeCloneModal;
