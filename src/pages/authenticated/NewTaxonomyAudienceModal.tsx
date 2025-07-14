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

const emptyAudienceDetails = {
  taxonomyNodeId: 0,
  audienceName: "",
};

interface AudienceForm {
  taxonomyNodeId: number;
  audienceName: string;
}

interface NewTaxonomyAudienceModalProps extends ModalProps {
  currentTaxonomy?: Taxonomy;
  onAudienceCreated?: () => void;
}

const NewTaxonomyAudienceModal: React.FC<NewTaxonomyAudienceModalProps> = ({
  currentTaxonomy,
  onAudienceCreated,
  ...props
}) => {
  const [form, setForm] = useState<AudienceForm>(emptyAudienceDetails);
  const [isLoading, setIsLoading] = useState(false);

  const nodeOptions = useMemo(() => {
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
    setForm(emptyAudienceDetails);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (
      form.taxonomyNodeId === 0 &&
      Object.keys(currentTaxonomy?.nodes || {}).length > 0
    ) {
      toast.error("Please select a taxonomy node");
      return;
    }

    if (!form.audienceName.trim()) {
      toast.error("Audience name is required");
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
        name: form.audienceName,
        parentId: form.taxonomyNodeId,
        type: "conversation" as const,
      };
      console.log("Creating taxonomy node with data:", nodeData);
      await API.createTaxonomyNode(nodeData);

      toast.success("Audience created successfully");
      setForm(emptyAudienceDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      onAudienceCreated?.();
    } catch {
      toast.error("Failed to create audience");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      title="Create a new Audience"
      description="Build a new audience based on filters, behaviors, or imported data"
      {...props}
      onOpenChange={handleOnclose}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Taxonomy"
            tooltip="The taxonomy under which this audience will be organized"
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
            tooltip="Choose where to place this audience in the hierarchy"
          />
          <Select
            className="border border-neutral-300 !rounded-md text-sm"
            value={nodeOptions.find(
              (option) => option.value === form.taxonomyNodeId
            )}
            onChange={(option: { value: number; label: string } | null) =>
              setForm({ ...form, taxonomyNodeId: option?.value || 0 })
            }
            options={nodeOptions}
            placeholder="Select parent folder"
          />
        </label>

        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Audience Name"
            tooltip="Enter a descriptive name for your audience that clearly identifies its purpose"
            required
          />
          <Input
            type="text"
            value={form.audienceName}
            onChange={(e) => setForm({ ...form, audienceName: e.target.value })}
            placeholder="E.g., Tech Enthusiasts Age 25-35"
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
            disabled={isLoading || !form.audienceName.trim()}
            loading={isLoading}
          >
            Create Audience
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewTaxonomyAudienceModal;
