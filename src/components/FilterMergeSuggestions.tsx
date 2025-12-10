import React, { useMemo } from "react";

import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import SingleFilterEditor from "@/components/SingleFilterEditor";
import { useAudienceFiltersSchema } from "@/hooks/useAudienceFiltersSchema";
import { useCurrentConversation } from "@/hooks/useCurrentConversation";
import useCurrentOrganizationUntransformed from "@/hooks/useCurrentOrganizationUntransformed";
import { camelCaseToSnakeCase } from "@/lib/caseUtils";
import { API } from "@/lib/services/api";
import { CustomAttributeFilter } from "@/models/Audience";
import { ActionDelta } from "@/models/HistoryItem/Common";

export interface FilterMergeSuggestionsProps {
  thread?: string;
  currentFilters?: Record<string, string[]>;
  originalDelta?: ActionDelta;
  delta?: ActionDelta;
  onDeltaChange?: (delta: ActionDelta) => void;
}

/**
 * Displays filter merge suggestions with additions, removals, and preview sections.
 */
const FilterMergeSuggestions: React.FC<FilterMergeSuggestionsProps> = ({
  thread,
  currentFilters = {},
  originalDelta = {},
  delta = {},
  onDeltaChange,
}) => {
  const { data: conversation } = useCurrentConversation();
  const conversationQuery = useCurrentConversation();

  const { data: { organization: currentOrganization } = {} } =
    useCurrentOrganizationUntransformed();

  const { data: audienceFiltersSchema } = useAudienceFiltersSchema(
    conversation?.audience?.filters
  );

  const customAttributesFilter = useMemo(() => {
    if (!currentOrganization?.custom_attributes || !conversationQuery.data)
      return null;

    if (conversationQuery.data.dataSource?.name !== "Predactiv") {
      return null;
    }

    const customAttributeValues = Object.values(
      currentOrganization.custom_attributes
    );
    if (customAttributeValues.length === 0) return null;

    return {
      key: "custom_attributes",
      label: "Custom Attributes",
      options: customAttributeValues.map((attr) => ({
        value: attr.key,
        label: attr.name,
        disabled: false,
        data: attr,
      })),
      disabled: false,
      sortOptions: true,
    };
  }, [currentOrganization?.custom_attributes, conversationQuery]);

  const filtersSchema = useMemo(() => {
    const filters = [...(audienceFiltersSchema || [])];
    if (customAttributesFilter) {
      filters.push(customAttributesFilter);
    }
    return filters;
  }, [audienceFiltersSchema, customAttributesFilter]);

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
    const removalTracker: Record<string, string[]> = {}; // Track what's being removed

    // Start with all current filters
    Object.entries(currentFilters).forEach(([key, values]) => {
      if (Array.isArray(values)) {
        result[key] = values.filter((v): v is string => typeof v === "string");
      }
    });

    // Process removals: track them for display and apply to result
    Object.entries(removals).forEach(([key, valuesToRemove]) => {
      const normalizedKey = camelCaseToSnakeCase(key);
      const isCustomAttributes = normalizedKey === "custom_attributes";
      const hasCustomAttributeObjects =
        isCustomAttributes &&
        Array.isArray(valuesToRemove) &&
        valuesToRemove.length > 0 &&
        typeof valuesToRemove[0] === "object";

      const valuesToRemoveAsStrings: string[] = hasCustomAttributeObjects
        ? (valuesToRemove as CustomAttributeFilter[]).map((attr) => attr.key)
        : (valuesToRemove as string[]);

      if (valuesToRemoveAsStrings.length === 0) {
        return;
      }

      removalTracker[normalizedKey] = valuesToRemoveAsStrings;

      const currentFilterValues = result[normalizedKey];
      if (currentFilterValues) {
        const removeSet = new Set(valuesToRemoveAsStrings);
        const remainingValues = currentFilterValues.filter(
          (value) => !removeSet.has(value)
        );

        if (remainingValues.length > 0) {
          result[normalizedKey] = remainingValues;
        } else {
          // Remove the filter entirely if no values remain
          delete result[normalizedKey];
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

    return { result, removalTracker };
  }, [currentFilters, additions, removals]);

  const hasAdditions = Object.keys(additions).length > 0;
  const hasRemovals = Object.keys(removals).length > 0;

  const canUndoAdditions = useMemo(() => {
    return (
      hasAdditions &&
      JSON.stringify(additions) !==
        JSON.stringify(originalDelta.additions || {})
    );
  }, [additions, originalDelta.additions, hasAdditions]);

  const canUndoRemovals = useMemo(() => {
    return (
      hasRemovals &&
      JSON.stringify(removals) !== JSON.stringify(originalDelta.removals || {})
    );
  }, [removals, originalDelta.removals, hasRemovals]);

  const hasPreview = useMemo(() => {
    const currentKeys = Object.keys(currentFilters);

    // If current is empty and we only have additions, preview is redundant
    if (currentKeys.length === 0 && hasAdditions && !hasRemovals) {
      return false;
    }

    // Check if preview differs from current - compare structure and values
    return JSON.stringify(currentFilters) !== JSON.stringify(preview.result);
  }, [currentFilters, preview, hasAdditions, hasRemovals]);

  const previewMetadata = useMemo(() => {
    const metadata: Record<
      string,
      { variant: "default" | "addition" | "removal"; values?: string[] }
    > = {};

    const hasValuesChanged = (current: string[], preview: string[]) => {
      if (current.length !== preview.length) return true;
      const currentSet = new Set(current);
      return preview.some((value) => !currentSet.has(value));
    };

    Object.keys(preview.result).forEach((key) => {
      const currentValues = currentFilters[key];
      const previewValues = preview.result[key];

      const isNewFilter = !currentValues;
      const hasChanged =
        currentValues && hasValuesChanged(currentValues, previewValues);

      metadata[key] = {
        variant: isNewFilter || hasChanged ? "addition" : "default",
      };
    });

    Object.entries(preview.removalTracker).forEach(([key, removedValues]) => {
      metadata[`${key}__removal`] = {
        variant: "removal",
        values: removedValues,
      };
    });

    return metadata;
  }, [currentFilters, preview]);

  const handleAdditionsChange = (filterKey: string, newValue?: string[]) => {
    const currentAdditions = (delta.additions || {}) as Record<
      string,
      string[] | CustomAttributeFilter[]
    >;

    const newAdditions: Record<string, string[] | CustomAttributeFilter[]> = {};
    const normalizedFilterKey = camelCaseToSnakeCase(filterKey);

    Object.entries(currentAdditions).forEach(([key, value]) => {
      const normalizedKey = camelCaseToSnakeCase(key);
      if (normalizedKey !== normalizedFilterKey) {
        newAdditions[key] = value;
      }
    });

    if (newValue && newValue.length > 0) {
      // For custom_attributes, maintain the full CustomAttributeFilter objects
      if (normalizedFilterKey === "custom_attributes") {
        const schema = filtersSchema.find((f) => f.key === normalizedFilterKey);

        // Map selected keys to full CustomAttributeFilter objects using schema
        if (schema?.options) {
          newAdditions[normalizedFilterKey] = newValue
            .map((key) => {
              const option = schema.options?.find((opt) => opt.value === key);
              // Options for custom_attributes have a 'data' field with CustomAttributeFilter
              return (option as { data?: CustomAttributeFilter })?.data;
            })
            .filter(
              (data): data is CustomAttributeFilter => data !== undefined
            );
        } else {
          // Fallback: try to preserve existing objects
          const currentCustomAttrs = currentAdditions[
            filterKey
          ] as CustomAttributeFilter[];
          newAdditions[normalizedFilterKey] =
            currentCustomAttrs?.filter((attr) => newValue.includes(attr.key)) ||
            [];
        }
      } else {
        newAdditions[normalizedFilterKey] = newValue;
      }
    }

    const newDelta = {
      ...delta,
      additions: newAdditions,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: newAdditions,
        removals: undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send additions to server:", error);
      });
    }
  };

  const handleRemovalsChange = (filterKey: string, newValue?: string[]) => {
    const currentRemovals = (delta.removals || {}) as Record<
      string,
      string[] | CustomAttributeFilter[]
    >;

    const newRemovals: Record<string, string[] | CustomAttributeFilter[]> = {};
    const normalizedFilterKey = camelCaseToSnakeCase(filterKey);

    Object.entries(currentRemovals).forEach(([key, value]) => {
      const normalizedKey = camelCaseToSnakeCase(key);
      if (normalizedKey !== normalizedFilterKey) {
        newRemovals[key] = value;
      }
    });

    if (newValue && newValue.length > 0) {
      // For custom_attributes, maintain the full CustomAttributeFilter objects
      if (normalizedFilterKey === "custom_attributes") {
        const schema = filtersSchema.find((f) => f.key === normalizedFilterKey);

        // Map selected keys to full CustomAttributeFilter objects using schema
        if (schema?.options) {
          newRemovals[normalizedFilterKey] = newValue
            .map((key) => {
              const option = schema.options?.find((opt) => opt.value === key);
              // Options for custom_attributes have a 'data' field with CustomAttributeFilter
              return (option as { data?: CustomAttributeFilter })?.data;
            })
            .filter(
              (data): data is CustomAttributeFilter => data !== undefined
            );
        } else {
          // Fallback: try to preserve existing objects
          const currentCustomAttrs = currentRemovals[
            filterKey
          ] as CustomAttributeFilter[];
          newRemovals[normalizedFilterKey] =
            currentCustomAttrs?.filter((attr) => newValue.includes(attr.key)) ||
            [];
        }
      } else {
        newRemovals[normalizedFilterKey] = newValue;
      }
    }

    const newDelta = {
      ...delta,
      removals: newRemovals,
    };
    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: undefined,
        removals: newRemovals,
        thread,
      }).catch((error) => {
        console.error("Failed to send removals to server:", error);
      });
    }
  };

  const handleUndo = (section: "additions" | "removals" | "preview") => {
    const newDelta = { ...delta };

    if (section === "additions") {
      newDelta.additions = originalDelta.additions || {};
    } else if (section === "removals") {
      newDelta.removals = originalDelta.removals || {};
    }

    onDeltaChange?.(newDelta);

    if (conversation?._id && thread) {
      API.updateConversationSuggestions(conversation._id, {
        additions: section === "additions" ? newDelta.additions : undefined,
        removals: section === "removals" ? newDelta.removals : undefined,
        thread,
      }).catch((error) => {
        console.error("Failed to send undo to server:", error);
      });
    }
  };

  return (
    <MergeSuggestionsLayout
      hasAdditions={hasAdditions}
      hasRemovals={hasRemovals}
      hasPreview={hasPreview}
      additionsCount={Object.keys(additions).length}
      removalsCount={Object.keys(removals).length}
      previewCount={Object.keys(preview).length}
      onUndo={handleUndo}
      canUndoAdditions={canUndoAdditions}
      canUndoRemovals={canUndoRemovals}
      additions={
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
      }
      removals={
        <div className="flex gap-2 flex-wrap">
          {Object.entries(removals).map(([filterKey, filterValues]) => {
            const normalizedKey = camelCaseToSnakeCase(filterKey);
            const schema = filtersSchema.find(
              (filter) => filter.key === normalizedKey
            );

            let normalizedValues: string[];
            if (
              normalizedKey === "custom_attributes" &&
              Array.isArray(filterValues)
            ) {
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
      }
      preview={
        <div className="flex gap-2 flex-wrap">
          {[
            ...Object.entries(preview.result).map(
              ([filterKey, filterValues]) => ({
                type: "result" as const,
                filterKey,
                filterValues,
              })
            ),
            ...Object.entries(preview.removalTracker).map(
              ([filterKey, removedValues]) => ({
                type: "removal" as const,
                filterKey,
                filterValues: removedValues,
              })
            ),
          ].map(({ type, filterKey, filterValues }) => {
            const schema = filtersSchema.find(
              (filter) => filter.key === filterKey
            );

            if (type === "removal") {
              return (
                <SingleFilterEditor
                  key={`preview-removal-${filterKey}`}
                  schema={schema}
                  value={filterValues}
                  onChange={() => {}}
                  readOnly
                  variant="removal"
                />
              );
            }

            return (
              <SingleFilterEditor
                key={`preview-${filterKey}`}
                schema={schema}
                value={filterValues}
                onChange={() => {}}
                readOnly
                variant={previewMetadata[filterKey]?.variant || "default"}
              />
            );
          })}
        </div>
      }
    />
  );
};

export default FilterMergeSuggestions;
