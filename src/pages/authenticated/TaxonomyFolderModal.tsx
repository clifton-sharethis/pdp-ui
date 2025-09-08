import { useQuery } from "@tanstack/react-query";
import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import TaxonomyNodeSelect from "@/components/TaxonomyNodeSelect";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { flattenTreeToNodes } from "@/lib/taxonomyUtils";
import { Taxonomy, TaxonomyNode } from "@/models/Taxonomy";

const folderDefaults = {
  name: "",
  parentId: 0,
};

interface FolderData {
  name: string;
  parentId: number;
}

interface TaxonomyFolderModalProps extends ModalProps {
  taxonomy?: Taxonomy;
  onFolderCreate?: () => void;
  editNode?: TaxonomyNode | null;
  currentFolderId?: number | null;
}

const TaxonomyFolderModal: React.FC<TaxonomyFolderModalProps> = ({
  taxonomy,
  onFolderCreate,
  editNode,
  currentFolderId,
  ...props
}) => {
  const [data, setData] = useState<FolderData>(folderDefaults);
  const [isLoading, setIsLoading] = useState(false);

  const taxonomyTreeQuery = useQuery({
    queryKey: ["taxonomy-tree", taxonomy?._id],
    queryFn: () => API.getTaxonomyTree(taxonomy!._id),
    enabled: !!taxonomy?._id,
  });

  useEffect(
    function initData() {
      if (editNode && editNode.type === "folder") {
        setData({ name: editNode.name, parentId: editNode.parentId });
      } else {
        const defaultParentId = currentFolderId ?? 0;
        setData({ name: "", parentId: defaultParentId });
      }
    },
    [editNode, currentFolderId]
  );

  const isEditMode = editNode && editNode.type === "folder";
  const hasNodes = useMemo(() => {
    if (!taxonomyTreeQuery.data || taxonomyTreeQuery.data.length === 0)
      return false;

    const { orderedNodes } = flattenTreeToNodes(taxonomyTreeQuery.data);
    const folderNodes = orderedNodes.filter((node) => node.type === "folder");

    // If editing, exclude the current node
    const availableFolders = isEditMode
      ? folderNodes.filter((node) => node.id !== editNode.id)
      : folderNodes;

    return availableFolders.length > 0;
  }, [taxonomyTreeQuery.data, isEditMode, editNode?.id]);

  useEffect(
    function autoSelectSingleFolder() {
      if (
        !props.open ||
        !taxonomyTreeQuery.data ||
        taxonomyTreeQuery.data.length === 0
      )
        return;

      const { orderedNodes } = flattenTreeToNodes(taxonomyTreeQuery.data);
      const folderNodes = orderedNodes.filter((node) => node.type === "folder");

      const availableFolders = isEditMode
        ? folderNodes.filter((node) => node.id !== editNode.id)
        : folderNodes;

      if (
        availableFolders.length === 1 &&
        (!isEditMode || data.parentId === 0)
      ) {
        setData((prev) => ({ ...prev, parentId: availableFolders[0].id }));
      }
    },
    [props.open, taxonomyTreeQuery.data, isEditMode, editNode?.id, data.parentId]
  );

  const handleOnClose = () => {
    const { onOpenChange } = props;
    const defaultParentId = currentFolderId ?? 0;
    setData({ name: "", parentId: defaultParentId });
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!data.name.trim()) {
      toast.error("Folder name is required");
      return;
    }

    if (!taxonomy?._id) {
      toast.error("No taxonomy selected");
      return;
    }

    setIsLoading(true);

    try {
      if (editNode && editNode.type === "folder") {
        const nodeData = {
          taxonomyId: taxonomy._id,
          nodeId: editNode.id,
          name: data.name,
          parentId: data.parentId,
        };
        console.log("Updating folder node with data:", nodeData);
        await API.updateTaxonomyNode(nodeData);
        toast.success("Folder updated successfully");
      } else {
        const nodeData = {
          taxonomyId: taxonomy._id,
          name: data.name,
          parentId: data.parentId,
          type: "folder" as const,
        };
        console.log("Creating folder node with data:", nodeData);
        await API.createTaxonomyNode(nodeData);
        toast.success("Folder created successfully");
      }

      setData(folderDefaults);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      onFolderCreate?.();
    } catch {
      const action = editNode ? "update" : "create";
      toast.error(`Failed to ${action} folder`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title={
        isEditMode ? "Edit Taxonomy Folder" : "Create a new Taxonomy Folder"
      }
      description={
        isEditMode
          ? "Edit the folder details"
          : "Create a folder to organize your taxonomy nodes"
      }
      {...props}
      onOpenChange={handleOnClose}
      autoFocus
      autoFocusIndex={hasNodes ? 2 : 1}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Taxonomy"
            tooltip="The taxonomy where this folder will be created"
          />
          <Input
            type="text"
            value={taxonomy?.name || ""}
            readOnly
            className="bg-gray-100 text-gray-600 cursor-not-allowed"
            placeholder="No taxonomy selected"
          />
        </label>

        {hasNodes && (
          <label className="flex flex-col gap-2">
            <FieldLabel
              label="Parent Folder"
              tooltip="Choose where to place this folder in the hierarchy"
            />
            <TaxonomyNodeSelect
              nodeType="folder"
              taxonomyId={taxonomy?._id}
              value={data.parentId}
              onChange={(parentId) => setData({ ...data, parentId })}
              placeholder="Select parent folder"
              includeRoot={true}
              excludeNodeId={editNode?.id}
            />
          </label>
        )}

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Folder Name"
            tooltip="Enter a descriptive name for your folder"
            required
          />
          <Input
            type="text"
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
            placeholder="E.g., Sports Categories"
            required
          />
        </label>

        <div className="pt-4 flex flex-row justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={handleOnClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            disabled={isLoading || !data.name.trim()}
            loading={isLoading}
          >
            {isEditMode ? "Update Folder" : "Create Folder"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TaxonomyFolderModal;
