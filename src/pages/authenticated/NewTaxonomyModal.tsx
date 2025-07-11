import React, { useState } from "react";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import { mockTaxonomies } from "@/mock-data/taxonomy";
import { Taxonomy } from "@/models/Taxonomy";

const emptyTaxonomyDetails = {
  name: "",
};

interface TaxonomyForm {
  name: string;
}

const NewTaxonomyModal: React.FC<ModalProps> = ({ ...props }) => {
  const [form, setForm] = useState<TaxonomyForm>(emptyTaxonomyDetails);
  const [isLoading, setIsLoading] = useState(false);

  const handleOnclose = () => {
    const { onOpenChange } = props;
    setForm(emptyTaxonomyDetails);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Taxonomy name is required");
      return;
    }

    setIsLoading(true);

    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Add to mock data (in real app this would be an API call)
      const newTaxonomy: Taxonomy = {
        _id: `tax${mockTaxonomies.length + 1}`,
        name: form.name,
        estimatedSize: 0,
        created_by: {
          _id: "current_user",
          email: "current.user@example.com",
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockTaxonomies.push(newTaxonomy);

      toast.success("Taxonomy created successfully");
      setForm(emptyTaxonomyDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);

      // In a real app, this would trigger a query invalidation
      window.location.reload();
    } catch {
      toast.error("Failed to create taxonomy");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      title="Create a new Taxonomy"
      description="Group multiple audiences under shared delivery settings such as destination, data source, and country."
      {...props}
      onOpenChange={handleOnclose}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <FieldLabel
            label="Taxonomy Name"
            tooltip="Enter a descriptive name for your taxonomy that will help organize your audiences"
            required
          />
          <Input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="E.g., Comic Books"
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
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewTaxonomyModal;
