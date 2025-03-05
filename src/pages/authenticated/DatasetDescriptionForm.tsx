import React, { ChangeEvent } from "react";

import { Input } from "@/components/Input";
import Select from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { Dataset } from "@/models/Dataset";

export type DatasetDescription = Pick<
  Dataset,
  "name" | "category" | "description"
>;

interface DatasetDescriptionFormProps {
  data: DatasetDescription;
  onDataChange?: (data: DatasetDescription) => void;
}

const DatasetDescriptionForm: React.FC<DatasetDescriptionFormProps> = ({
  data,
  onDataChange,
}) => {
  function handleNameChange(event: ChangeEvent<HTMLInputElement>): void {
    const { name, value } = event.target;
    onDataChange?.({ ...data, [name]: value });
  }

  function handleCategoryChange(value: string): void {
    onDataChange?.({ ...data, category: value });
  }

  function handleDescriptionChange(
    event: ChangeEvent<HTMLTextAreaElement>
  ): void {
    const { name, value } = event.target;
    onDataChange?.({ ...data, [name]: value });
  }

  return (
    <>
      <label className="flex flex-col gap-2">
        <span className="text-small">Dataset Name</span>
        <Input
          type="text"
          placeholder="Enter dataset name..."
          name="name"
          value={data.name}
          onChange={handleNameChange}
          required
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-small">Category</span>
        <Select
          className="border border-neutral-300 !rounded-md text-sm"
          placeholder="Select a category"
          options={[{ value: "Audience Data", label: "Audience Data" }]}
          value={
            data.category
              ? { label: data.category, value: data.category }
              : null
          }
          onChange={({ value }: { value: string }) =>
            handleCategoryChange(value)
          }
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-small">Description</span>
        <Textarea
          placeholder="Enter a description..."
          name="description"
          value={data.description}
          rows={4}
          onChange={handleDescriptionChange}
        />
      </label>
    </>
  );
};

export default DatasetDescriptionForm;
