import React, { useState, useMemo } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Select from "@/components/Select";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import {
  buildHierarchyPath,
  sortNodesHierarchically,
} from "@/lib/taxonomyUtils";
import { Taxonomy } from "@/models/Taxonomy";

const emptyFolderDetails = {
  name: "",
  parentId: 0,
};

interface FolderForm {
  name: string;
  parentId: number;
}

interface NewTaxonomyFolderModalProps extends ModalProps {
  currentTaxonomy?: Taxonomy;
  onFolderCreated?: () => void;
}

const NewTaxonomyFolderModal: React.FC<NewTaxonomyFolderModalProps> = ({
  currentTaxonomy,
  onFolderCreated,
  ...props
}) => {
  const [form, setForm] = useState<FolderForm>(emptyFolderDetails);
  const [isLoading, setIsLoading] = useState(false);

  const folderOptions = useMemo(() => {
    if (!currentTaxonomy?.nodes) return [];

    const nodes = Object.values(currentTaxonomy.nodes);
    const folderNodes = nodes.filter((node) => node.type === "folder");
    const sortedNodes = sortNodesHierarchically(folderNodes);

    return [
      { value: 0, label: "Root" },
      ...sortedNodes.map((node) => ({
        value: node.id,
        label: buildHierarchyPath(node, currentTaxonomy.nodes),
      })),
    ];
  }, [currentTaxonomy?.nodes]);

  const handleOnclose = () => {
    const { onOpenChange } = props;
    setForm(emptyFolderDetails);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Folder name is required");
      return;
    }

    if (!currentTaxonomy?._id) {
      toast.error("No taxonomy selected");
      return;
    }

    setIsLoading(true);

    try {
      const nodeData = {
        taxonomyId: currentTaxonomy._id,
        name: form.name,
        parentId: form.parentId,
        type: "folder" as const,
      };
      console.log("Creating folder node with data:", nodeData);
      await API.createTaxonomyNode(nodeData);

      toast.success("Folder created successfully");
      setForm(emptyFolderDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      onFolderCreated?.();
    } catch {
      toast.error("Failed to create folder");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      title="Create a new Folder"
      description="Create a folder to organize your taxonomy nodes"
      {...props}
      onOpenChange={handleOnclose}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Taxonomy"
            tooltip="The taxonomy where this folder will be created"
          />
          <Input
            type="text"
            value={currentTaxonomy?.name || ""}
            readOnly
            className="bg-gray-100 text-gray-600 cursor-not-allowed"
            placeholder="No taxonomy selected"
          />
        </label>

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Parent Folder"
            tooltip="Choose where to place this folder in the hierarchy"
          />
          <Select
            className="border border-neutral-300 !rounded-md text-sm"
            value={folderOptions.find(
              (option) => option.value === form.parentId
            )}
            onChange={(option: { value: number; label: string } | null) => setForm({ ...form, parentId: option?.value || 0 })}
            options={folderOptions}
            placeholder="Select parent folder"
            isClearable={false}
          />
        </label>

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Folder Name"
            tooltip="Enter a descriptive name for your folder"
            required
          />
          <Input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="E.g., Sports Categories"
            required
          />
        </label>

        <div className="pt-4 flex flex-row justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleOnclose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="default"
            disabled={isLoading || !form.name.trim()}
            loading={isLoading}
          >
            Create Folder
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewTaxonomyFolderModal;
