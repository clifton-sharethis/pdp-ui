import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import Button from "@/components/Button";
import Modal, { ModalProps } from "@/components/Modal";
import { API } from "@/lib/services/api";
import { Dataset } from "@/models/Dataset";
import { getDatasetsListQueryKey } from "@/queries/dataset";

import DatasetDescriptionForm, {
  DatasetDescription,
} from "./DatasetDescriptionForm";

const emptyDatasetDetails = {
  name: "",
  category: "",
  description: "",
};

const NewDatasetModal: React.FC<ModalProps> = ({ ...props }) => {
  const queryClient = useQueryClient();

  const navigate = useNavigate();

  const [form, setForm] = useState<DatasetDescription>(emptyDatasetDetails);

  const newDatasetMutation = useMutation({
    mutationFn: (dataset: Dataset) => API.createDataset(dataset),
    onSuccess: (data) => {
      toast.success("Dataset created successfully");
      queryClient.invalidateQueries({
        queryKey: getDatasetsListQueryKey(),
      });
      setForm(emptyDatasetDetails);
      const { onOpenChange } = props;
      onOpenChange?.(false);
      navigate(`/datasets/${data._id}`);
    },
    onError: (error) => {
      toast.error(
        error?.message || "Failed to create dataset. Please try again."
      );
    }
  });

  const handleOnclose = () => {
    const { onOpenChange } = props;
    setForm(emptyDatasetDetails);
    onOpenChange?.(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    newDatasetMutation.mutate({ ...form, suppressSeed: true, turbo: false } as Dataset);
  };

  return (
    <Modal
      className="text-neutral-200 "
      title="New Dataset"
      description="Create a new dataset"
      {...props}
      onOpenChange={handleOnclose}
      autoFocus
    >
      <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
        <DatasetDescriptionForm data={form} onDataChange={setForm} />

        <div className="pt-4 flex flex-row justify-end">
          <Button className="self-end" disabled={newDatasetMutation.isPending}>
            Create Dataset
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewDatasetModal;
