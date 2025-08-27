import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import FieldLabel from "@/components/FieldLabel";
import { Input } from "@/components/Input";
import Modal, { ModalProps } from "@/components/Modal";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { Taxonomy } from "@/models/Taxonomy";

const taxonomyDefaults = {
  name: "",
};

interface TaxonomyForm {
  name: string;
}

interface NewTaxonomyModalProps extends ModalProps {
  editTaxonomy?: Taxonomy | null;
  onTaxonomyCreate?: () => void;
}

const TaxonomyModal: React.FC<NewTaxonomyModalProps> = ({
  editTaxonomy,
  onTaxonomyCreate,
  ...props
}) => {
  const [data, setData] = useState<TaxonomyForm>(taxonomyDefaults);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (editTaxonomy) {
      setData({ name: editTaxonomy.name });
    } else {
      setData(taxonomyDefaults);
    }
  }, [editTaxonomy]);

  const handleOnclose = () => {
    const { onOpenChange } = props;
    setData(taxonomyDefaults);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!data.name.trim()) {
      toast.error("Taxonomy name is required");
      return;
    }

    setIsLoading(true);

    try {
      if (editTaxonomy) {
        await API.updateTaxonomy({
          taxonomyId: editTaxonomy._id,
          name: data.name,
        });
        toast.success("Taxonomy updated successfully");
      } else {
        const newTaxonomy = await API.createTaxonomy({ name: data.name });
        toast.success("Taxonomy created successfully");
        navigate(`/taxonomy-management/${newTaxonomy._id}`);
      }

      setData(taxonomyDefaults);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      onTaxonomyCreate?.();
    } catch {
      const action = editTaxonomy ? "update" : "create";
      toast.error(`Failed to ${action} taxonomy`);
    } finally {
      setIsLoading(false);
    }
  };

  const isEditMode = !!editTaxonomy;

  return (
    <Modal
      className="text-neutral-200"
      wrapperClassName="max-w-2xl"
      title={isEditMode ? "Rename Taxonomy" : "Create a new Taxonomy"}
      description={
        isEditMode
          ? "Update the taxonomy name"
          : "Create a hierarchical structure to organize and manage audiences based on categories relevant to your business."
      }
      {...props}
      onOpenChange={handleOnclose}
      autoFocus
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
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
            placeholder="E.g., Comic Books"
            required
          />
        </label>

        <div className="pt-4 flex flex-row justify-end gap-2">
          <Button
            type="submit"
            variant="default"
            disabled={isLoading || !data.name.trim()}
            loading={isLoading}
          >
            {isEditMode ? "Update Taxonomy" : "Create Taxonomy"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TaxonomyModal;
