import React, { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";

const emptyTaxonomyDetails = {
  name: "",
};

interface TaxonomyForm {
  name: string;
}

const NewTaxonomyModal: React.FC<ModalProps> = ({ ...props }) => {
  const [form, setForm] = useState<TaxonomyForm>(emptyTaxonomyDetails);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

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
      const newTaxonomy = await API.createTaxonomy({ name: form.name });

      toast.success("Taxonomy created successfully");
      setForm(emptyTaxonomyDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      navigate(`/taxonomy-management/${newTaxonomy._id}`);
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
            type="submit"
            variant="default"
            disabled={isLoading || !form.name.trim()}
            loading={isLoading}
          >
            Create Taxonomy
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewTaxonomyModal;
