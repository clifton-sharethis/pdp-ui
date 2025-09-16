import { useQueryClient } from "@tanstack/react-query";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";

import { API } from "@/lib/services/api";
import { Conversation } from "@/models/Conversation";
import { TaxonomyNode } from "@/models/Taxonomy";

import Modal, { ModalProps } from "./Modal";
import TaxonomyNodeSelect from "./TaxonomyNodeSelect";
import TaxonomySelect from "./TaxonomySelect";
import Button from "./ui/ShadcnButton";

interface AddToTaxonomyModalProps extends Omit<ModalProps, "children"> {
  conversation: Conversation;
  onSuccess?: (taxonomyNode: TaxonomyNode) => void;
}

const AddToTaxonomyModal: React.FC<AddToTaxonomyModalProps> = ({
  conversation,
  onSuccess,
  onOpenChange,
  ...props
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedTaxonomyId, setSelectedTaxonomyId] = useState<string>("");
  const [selectedParentId, setSelectedParentId] = useState<number>(0);
  const [audienceName, setAudienceName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(
    function resetModalState() {
      if (props.open) {
        setSelectedTaxonomyId("");
        setSelectedParentId(0);
        setAudienceName(conversation.name || "");
      }
    },
    [props.open, conversation.name]
  );

  useEffect(
    function resetParentId() {
      setSelectedParentId(0);
    },
    [selectedTaxonomyId]
  );

  const handleAddToTaxonomy = async () => {
    if (!selectedTaxonomyId || !audienceName.trim()) {
      return;
    }

    try {
      setIsLoading(true);

      const taxonomyNode = await API.createTaxonomyNode({
        taxonomyId: selectedTaxonomyId,
        name: audienceName.trim(),
        parentId: selectedParentId,
        type: "conversation",
        conversationId: conversation._id,
      });

      await queryClient.invalidateQueries({
        queryKey: ["conversations"],
      });

      navigate(
        `/taxonomy-management/${selectedTaxonomyId}/audience/${taxonomyNode.id}/custom-insights`
      );

      onSuccess?.(taxonomyNode);
      onOpenChange?.(false);
    } catch (error) {
      console.error("Failed to add audience to taxonomy:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onOpenChange?.(false);
  };

  const handleAudienceNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAudienceName(e.target.value);
  };

  const canAdd = selectedTaxonomyId && audienceName.trim() && !isLoading;

  return (
    <Modal
      wrapperClassName="max-w-2xl"
      contentClassName="flex flex-col gap-4"
      title="Add to Taxonomy"
      description="Choose an existing taxonomy to add this audience to."
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button variant="ghost" onClick={handleCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleAddToTaxonomy}
            disabled={!canAdd}
            loading={isLoading}
          >
            Add to Taxonomy
          </Button>
        </>
      }
      {...props}
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">
            Select a taxonomy path
          </label>
          <div className="grid grid-cols-2 gap-3">
            <TaxonomySelect
              value={selectedTaxonomyId}
              onChange={setSelectedTaxonomyId}
              placeholder="Select a taxonomy..."
              hidePublicTaxonomies
            />
            <TaxonomyNodeSelect
              key={`${selectedTaxonomyId}-${selectedParentId}`}
              taxonomyId={selectedTaxonomyId}
              nodeType="folder"
              value={selectedParentId}
              onChange={setSelectedParentId}
              placeholder="Select a parent folder..."
              includeRoot={false}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">
            Audience name
          </label>
          <input
            type="text"
            value={audienceName}
            onChange={handleAudienceNameChange}
            placeholder="Enter audience name..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
        </div>
      </div>
    </Modal>
  );
};

export default AddToTaxonomyModal;
