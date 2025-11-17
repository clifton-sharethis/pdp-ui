import { MessagesSquare } from "lucide-react";
import React from "react";

import Card from "@/components/Card";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { CustomAttributeFilter } from "@/models/Audience";

interface FilterSchema {
  key: string;
  label?: string;
  options?: {
    label?: string;
    value: string;
  }[];
}

export interface FilterMergeSuggestionsProps {
  additions?: Record<string, string[] | CustomAttributeFilter[]>;
  removals?: Record<string, string[] | CustomAttributeFilter[]>;
  preview?: Record<string, string[]>;
  filtersSchema?: FilterSchema[];
  onAdditionsChange?: (filterKey: string, newValue?: string[]) => void;
  onRemovalsChange?: (filterKey: string, newValue?: string[]) => void;
}

/**
 * Displays filter merge suggestions with additions, removals, and preview sections.
 */
const FilterMergeSuggestions: React.FC<FilterMergeSuggestionsProps> = ({
  additions = {},
  removals = {},
  preview = {},
  filtersSchema = [],
  onAdditionsChange,
  onRemovalsChange,
}) => {
  const hasAdditions = Object.keys(additions).length > 0;
  const hasRemovals = Object.keys(removals).length > 0;
  const hasPreview = Object.keys(preview).length > 0;

  if (!hasAdditions && !hasRemovals) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-neutral-300 max-w-sm mx-auto gap-3">
        <MessagesSquare className="w-12 h-12 opacity-50" />
        <p className="text-sm text-center">
          No suggestions available.
          <br />
          Use the chat to ask for changes.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-2">
      {hasAdditions && (
        <div className="min-h-0">
          <Card label="Additions" contentClassName="overflow-y-auto">
            <div className="flex gap-2 flex-wrap">
              {Object.entries(additions).map(([filterKey, filterValues]) => {
                const normalizedKey = camelCaseToSnakeCase(filterKey);
                const schema = filtersSchema.find(
                  (filter) => filter.key === normalizedKey
                );

                let normalizedValues: string[];
                if (
                  normalizedKey === "custom_attributes" &&
                  Array.isArray(filterValues)
                ) {
                  // Check if it's an array of CustomAttributeFilter objects
                  if (
                    filterValues.length > 0 &&
                    typeof filterValues[0] === "object"
                  ) {
                    normalizedValues = (
                      filterValues as CustomAttributeFilter[]
                    ).map((attr) => attr.key);
                  } else {
                    normalizedValues = filterValues as string[];
                  }
                } else {
                  normalizedValues = filterValues as string[];
                }

                // For custom_attributes, convert labels to values
                if (normalizedKey === "custom_attributes" && schema?.options) {
                  normalizedValues = normalizedValues
                    .map((label) => {
                      const option = schema.options?.find(
                        (opt) => opt.label === label
                      );
                      return option?.value || label;
                    })
                    .filter(Boolean);
                }

                return (
                  <SingleFilterEditor
                    key={`add-${filterKey}`}
                    schema={schema}
                    value={normalizedValues}
                    onChange={(newValue) =>
                      onAdditionsChange?.(normalizedKey, newValue)
                    }
                    skipConfirmation
                  />
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {hasRemovals && (
        <div className="min-h-0">
          <Card label="Removals" contentClassName="overflow-y-auto">
            <div className="flex gap-2 flex-wrap">
              {Object.entries(removals).map(([filterKey, filterValues]) => {
                const normalizedKey = camelCaseToSnakeCase(filterKey);
                const schema = filtersSchema.find(
                  (filter) => filter.key === normalizedKey
                );

                // Convert CustomAttributeFilter[] to string[] for display
                let normalizedValues: string[];
                if (
                  normalizedKey === "custom_attributes" &&
                  Array.isArray(filterValues)
                ) {
                  // Check if it's an array of CustomAttributeFilter objects
                  if (
                    filterValues.length > 0 &&
                    typeof filterValues[0] === "object"
                  ) {
                    normalizedValues = (
                      filterValues as CustomAttributeFilter[]
                    ).map((attr) => attr.key);
                  } else {
                    normalizedValues = filterValues as string[];
                  }
                } else {
                  normalizedValues = filterValues as string[];
                }

                // For custom_attributes, convert labels to values
                if (normalizedKey === "custom_attributes" && schema?.options) {
                  normalizedValues = normalizedValues
                    .map((label) => {
                      const option = schema.options?.find(
                        (opt) => opt.label === label
                      );
                      return option?.value || label;
                    })
                    .filter(Boolean);
                }

                return (
                  <SingleFilterEditor
                    key={`remove-${filterKey}`}
                    schema={schema}
                    value={normalizedValues}
                    onChange={(newValue) =>
                      onRemovalsChange?.(normalizedKey, newValue)
                    }
                    skipConfirmation
                  />
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {hasPreview && (hasAdditions || hasRemovals) && (
        <div className="flex-1 min-h-0">
          <Card
            className="h-full"
            contentClassName="overflow-y-auto"
            label="Preview"
          >
            <div className="flex gap-2 flex-wrap">
              {Object.entries(preview).map(([filterKey, filterValues]) => {
                const schema = filtersSchema.find(
                  (filter) => filter.key === filterKey
                );

                return (
                  <SingleFilterEditor
                    key={`preview-${filterKey}`}
                    schema={schema}
                    value={filterValues}
                    onChange={() => {}}
                    readOnly
                  />
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FilterMergeSuggestions;
