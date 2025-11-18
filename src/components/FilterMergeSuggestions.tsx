import { MessagesSquare } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";

import Card from "@/components/Card";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { API } from "@/lib/services/api";
import { CustomAttributeFilter } from "@/models/Audience";
import { ActionDelta } from "@/models/HistoryItem/Common";

interface FilterSchema {
  key: string;
  label?: string;
  options?: {
    label?: string;
    value: string;
  }[];
}

export interface FilterMergeSuggestionsProps {
  conversationId?: string;
  thread?: string;
  currentFilters?: Record<string, string[]>;
  initialDelta?: ActionDelta;
  filtersSchema?: FilterSchema[];
  onDeltaChange?: (delta: ActionDelta) => void;
}

/**
 * Displays filter merge suggestions with additions, removals, and preview sections.
 */
const FilterMergeSuggestions: React.FC<FilterMergeSuggestionsProps> = ({
  conversationId,
  thread,
  currentFilters = {},
  initialDelta = {},
  filtersSchema = [],
  onDeltaChange,
}) => {
  const [delta, setDelta] = useState<ActionDelta>(initialDelta);

  // Sync delta changes to parent
  useEffect(() => {
    onDeltaChange?.(delta);
  }, [delta, onDeltaChange]);

  // Sync initial delta from parent
  useEffect(() => {
    setDelta(initialDelta);
  }, [initialDelta]);

  const additions = useMemo(
    () =>
      delta.additions
        ? (delta.additions as Record<
            string,
            string[] | CustomAttributeFilter[]
          >)
        : {},
    [delta.additions]
  );

  const removals = useMemo(
    () =>
      delta.removals
        ? (delta.removals as Record<string, string[] | CustomAttributeFilter[]>)
        : {},
    [delta.removals]
  );

  const preview = useMemo(() => {
    const result: Record<string, string[]> = {};

    // Start with all current filters
    Object.entries(currentFilters).forEach(([key, values]) => {
      if (Array.isArray(values)) {
        result[key] = values.filter((v): v is string => typeof v === "string");
      }
    });

    // Apply removals
    Object.entries(removals).forEach(([key, valuesToRemove]) => {
      if (result[key]) {
        const removeSet = new Set(
          Array.isArray(valuesToRemove) ? (valuesToRemove as string[]) : []
        );
        result[key] = result[key].filter((v) => !removeSet.has(v));

        // Remove empty filters
        if (result[key].length === 0) {
          delete result[key];
        }
      }
    });

    // Apply additions
    Object.entries(additions).forEach(([key, valuesToAdd]) => {
      const normalizedKey = camelCaseToSnakeCase(key);
      const values = Array.isArray(valuesToAdd) ? valuesToAdd : [];

      let normalizedValues: string[];
      if (
        normalizedKey === "custom_attributes" &&
        values.length > 0 &&
        typeof values[0] === "object"
      ) {
        normalizedValues = (values as CustomAttributeFilter[]).map(
          (attr) => attr.key
        );
      } else {
        normalizedValues = values as string[];
      }

      if (!result[normalizedKey]) {
        result[normalizedKey] = [];
      }

      normalizedValues.forEach((value) => {
        if (!result[normalizedKey].includes(value)) {
          result[normalizedKey].push(value);
        }
      });
    });

    return result;
  }, [currentFilters, additions, removals]);

  const hasAdditions = Object.keys(additions).length > 0;
  const hasRemovals = Object.keys(removals).length > 0;
  const hasPreview = Object.keys(preview).length > 0;

  const handleAdditionsChange = (filterKey: string, newValue?: string[]) => {
    const currentAdditions = (delta.additions || {}) as Record<
      string,
      string[]
    >;
    const newAdditions = { ...currentAdditions };

    if (!newValue || newValue.length === 0) {
      delete newAdditions[filterKey];
    } else {
      newAdditions[filterKey] = newValue;
    }

    const newDelta = {
      ...delta,
      additions: newAdditions,
    };
    setDelta(newDelta);

    if (conversationId && thread) {
      API.updateConversationSuggestions(conversationId, {
        additions: newAdditions,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send additions to server:", error);
      });
    }
  };

  const handleRemovalsChange = (filterKey: string, newValue?: string[]) => {
    const currentRemovals = (delta.removals || {}) as Record<string, string[]>;
    const newRemovals = { ...currentRemovals };

    if (!newValue || newValue.length === 0) {
      delete newRemovals[filterKey];
    } else {
      newRemovals[filterKey] = newValue;
    }

    const newDelta = {
      ...delta,
      removals: newRemovals,
    };
    setDelta(newDelta);

    if (conversationId && thread) {
      API.updateConversationSuggestions(conversationId, {
        additions: undefined,
        removals: newRemovals,
        thread,
      }).catch((error) => {
        console.error("Failed to send removals to server:", error);
      });
    }
  };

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
                      handleAdditionsChange(normalizedKey, newValue)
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
                      handleRemovalsChange(normalizedKey, newValue)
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
