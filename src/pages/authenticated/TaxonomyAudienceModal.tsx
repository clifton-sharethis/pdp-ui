import { useQueryClient } from "@tanstack/react-query";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import TaxonomyNodeSelect from "@/components/TaxonomyNodeSelect";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { Taxonomy, TaxonomyNode } from "@/models/Taxonomy";

export interface AudienceCreationParams {
  taxonomy: Taxonomy;
  nodeId: number;
  audienceName: string;
}

const emptyAudienceDetails: Omit<AudienceCreationParams, "taxonomy"> = {
  nodeId: 0,
  audienceName: "",
};

export interface TaxonomyAudienceModalProps extends ModalProps {
  taxonomy?: Taxonomy;
  editNode?: TaxonomyNode | null;
  onAudienceCreate?: () => void;
  currentFolderId?: number | null;
  folderPath?: string;
}

const TaxonomyAudienceModal: React.FC<TaxonomyAudienceModalProps> = ({
  taxonomy,
  editNode,
  onAudienceCreate,
  currentFolderId,
  folderPath,
  ...props
}) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [data, setData] = useState(emptyAudienceDetails);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (editNode && editNode.type === "conversation") {
      setData({ nodeId: editNode.parentId, audienceName: editNode.name });
    } else {
      const defaultParentId = currentFolderId ?? 0;
      setData({ nodeId: defaultParentId, audienceName: "" });
    }
  }, [editNode, currentFolderId]);

  const handleOnclose = () => {
    const { onOpenChange } = props;
    const defaultParentId = currentFolderId ?? 0;
    setData({ nodeId: defaultParentId, audienceName: "" });
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (data.nodeId === 0 && Object.keys(taxonomy?.nodes || {}).length > 0) {
      toast.error("Please select a parent folder");
      return;
    }

    if (!data.audienceName.trim()) {
      toast.error("Audience name is required");
      return;
    }

    if (!taxonomy?._id) {
      toast.error("No taxonomy selected");
      return;
    }

    setIsLoading(true);

    try {
      if (editNode && editNode.type === "conversation") {
        const nodeData = {
          taxonomyId: taxonomy._id,
          nodeId: editNode.id,
          name: data.audienceName,
          parentId: data.nodeId,
        };
        await API.updateTaxonomyNode(nodeData);
        toast.success("Audience updated successfully");
      } else {
        const nodeData = {
          taxonomyId: taxonomy._id,
          name: data.audienceName,
          parentId: data.nodeId,
        };
        const createdAudience = await API.createTaxonomyAudience(nodeData);
        navigate(
          `/taxonomy-management/${taxonomy._id}/audience/${createdAudience.id}/assistant`,
          {
            state: {
              fromTaxonomyFolder: !!currentFolderId,
              folderPath: folderPath,
            },
          }
        );
        toast.success("Audience created successfully");
      }

      setData(emptyAudienceDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      onAudienceCreate?.();

      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["recentConversations"] });
    } catch {
      const action = editNode ? "update" : "create";
      toast.error(`Failed to ${action} audience`);
    } finally {
      setIsLoading(false);
    }
  };

  const isEditMode = editNode && editNode.type === "conversation";

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title={
        isEditMode ? "Edit Taxonomy Audience" : "Create a new Taxonomy Audience"
      }
      description={
        isEditMode
          ? "Edit the audience details"
          : "Build a new audience based on filters, behaviors, or imported data"
      }
      {...props}
      onOpenChange={handleOnclose}
      autoFocus
      autoFocusIndex={2}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Taxonomy"
            tooltip="The taxonomy under which this audience will be organized"
          />
          <Input
            type="text"
            value={taxonomy?.name || ""}
            readOnly
            className="bg-gray-100 text-gray-600 cursor-not-allowed"
            placeholder="No taxonomy selected"
          />
        </label>

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Parent Folder"
            tooltip="Choose where to place this audience in the hierarchy"
          />
          <TaxonomyNodeSelect
            nodeType="folder"
            taxonomyId={taxonomy?._id}
            value={data.nodeId}
            onChange={(nodeId) => setData({ ...data, nodeId })}
            placeholder="Select parent folder"
            includeRoot={false}
          />
        </label>

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Audience Name"
            tooltip="This name will appear in the Audience Builder and Delivery pages."
            required
          />
          <Input
            type="text"
            value={data.audienceName}
            onChange={(e) => setData({ ...data, audienceName: e.target.value })}
            placeholder="E.g., Tech Enthusiasts Age 25-35"
            required
          />
        </label>

        <div className="pt-4 flex flex-row justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={handleOnclose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            disabled={isLoading || !data.audienceName.trim()}
            loading={isLoading}
          >
            {isEditMode ? "Update Audience" : "Create Audience"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TaxonomyAudienceModal;
