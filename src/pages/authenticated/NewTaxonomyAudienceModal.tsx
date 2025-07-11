import React, { useState } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Select from "@/components/Select";
import Button from "@/components/ui/ShadcnButton";
import { mockTaxonomyDefinitions } from "@/mock-data/taxonomy";
import { Taxonomy } from "@/models/Taxonomy";

const emptyAudienceDetails = {
  taxonomyDefinition: "",
  audienceName: "",
};

interface AudienceForm {
  taxonomyDefinition: string;
  audienceName: string;
}

interface NewTaxonomyAudienceModalProps extends ModalProps {
  currentTaxonomy?: Taxonomy;
}

const NewTaxonomyAudienceModal: React.FC<NewTaxonomyAudienceModalProps> = ({ 
  currentTaxonomy,
  ...props 
}) => {
  const [form, setForm] = useState<AudienceForm>(emptyAudienceDetails);
  const [isLoading, setIsLoading] = useState(false);

  const handleOnclose = () => {
    const { onOpenChange } = props;
    setForm(emptyAudienceDetails);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.taxonomyDefinition.trim()) {
      toast.error("Taxonomy definition is required");
      return;
    }

    if (!form.audienceName.trim()) {
      toast.error("Audience name is required");
      return;
    }

    setIsLoading(true);

    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      toast.success("Audience created successfully");
      setForm(emptyAudienceDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);

      // In a real app, this would trigger a query invalidation
      window.location.reload();
    } catch {
      toast.error("Failed to create audience");
    } finally {
      setIsLoading(false);
    }
  };

  // Get taxonomy definitions for the current taxonomy
  const taxonomyDefinitionOptions = mockTaxonomyDefinitions
    .filter((def) => def.taxonomy_id === currentTaxonomy?._id)
    .map((def) => ({
      value: def._id,
      label: def.name,
    }));

  const handleTaxonomyDefinitionChange = (option: { value: string; label: string }) => {
    setForm({ ...form, taxonomyDefinition: option.label });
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
            label="Taxonomy Definition"
            tooltip="Select the specific definition within this taxonomy"
            required
          />
          <Select
            className="border border-neutral-300 !rounded-md text-sm"
            placeholder="Select a taxonomy definition..."
            options={taxonomyDefinitionOptions}
            value={
              form.taxonomyDefinition
                ? { label: form.taxonomyDefinition, value: form.taxonomyDefinition }
                : null
            }
            onChange={handleTaxonomyDefinitionChange}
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
            disabled={
              isLoading ||
              !form.taxonomyDefinition.trim() ||
              !form.audienceName.trim()
            }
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
