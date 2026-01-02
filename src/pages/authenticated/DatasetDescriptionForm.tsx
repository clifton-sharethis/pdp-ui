import React, { ChangeEvent } from "react";

import FieldLabel from "@/components/FieldLabel";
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

export enum Category {
  AUDIENCE_DATA = "Audience Data",
  MULTIPLE_SEED_DATA = "Multi Seed Data",
  SINGLE_SEED_DATA = "Single Seed Data",
}

export const CATEGORY_OPTIONS = [
  {
    label: "Insights and Activation",
    options: [{ value: Category.AUDIENCE_DATA, label: " Audience Data" }],
  },
  {
    label: "Lookalike Models",
    options: [
      { value: Category.MULTIPLE_SEED_DATA, label: " Multi Seed Data" },
      { value: Category.SINGLE_SEED_DATA, label: " Single Seed Data" },
    ],
  },
];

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
        <FieldLabel
          label="Dataset Name"
          tooltip="Enter a unique name that identifies your dataset"
          required
        />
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
        <FieldLabel
          label="Category"
          tooltip="Choose the category that best describes your dataset type"
          required
        />
        <Select
          className="border border-neutral-300 !rounded-md text-sm"
          placeholder="Select a category"
          options={CATEGORY_OPTIONS}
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
        <FieldLabel
          label="Description"
          tooltip="Provide additional details about your dataset content and purpose"
        />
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
