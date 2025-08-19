import React, { useEffect, useMemo, useState } from "react";

import { createFilterOptions, getFilterLabel } from "@/lib/filterUtils";
import { Audience } from "@/models/Audience";

import ActionBadge from "./ActionBadge";
import Modal, { ModalProps } from "./Modal";
import SectionHeader from "./SectionHeader";
import ShowMorePanel from "./ShowMorePanel";
import SingleFilterEditor from "./SingleFilterEditor";
import Button from "./ui/ShadcnButton";

interface TaxonomyAudienceMergeDialogProps
  extends Omit<ModalProps, "children"> {
  currentAudience: Audience;
  taxonomyAudience: Audience;
  onSubmit: (
    selectedKeywords: string[],
    selectedFilters: Record<string, string[]>
  ) => void;
  isLoading?: boolean;
}

interface MergePreview {
  newKeywords: string[];
  newFilters: Record<string, string[]>;
}

const TaxonomyAudienceMergeDialog: React.FC<
  TaxonomyAudienceMergeDialogProps
> = ({
  currentAudience,
  taxonomyAudience,
  onSubmit,
  onOpenChange,
  isLoading,
  ...props
}) => {
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, string[]>
  >({});

  const mergePreview = useMemo((): MergePreview => {
    const currentKeywords = new Set(currentAudience.keywords || []);
    const taxonomyKeywords = taxonomyAudience.keywords || [];
    const newKeywords = taxonomyKeywords.filter(
      (keyword) => !currentKeywords.has(keyword)
    );

    const currentFilters = currentAudience.filters || {};
    const taxonomyFilters = taxonomyAudience.filters || {};

    const newFilters: Record<string, string[]> = {};

    Object.entries(taxonomyFilters).forEach(([filterKey, filterValues]) => {
      const currentValues = new Set(currentFilters[filterKey] || []);
      const newValues = filterValues.filter(
        (value) => !currentValues.has(value)
      );

      if (newValues.length > 0) {
        newFilters[filterKey] = newValues;
      }
    });

    return {
      newKeywords,
      newFilters,
    };
  }, [currentAudience, taxonomyAudience]);

  useEffect(() => {
    setSelectedKeywords(mergePreview.newKeywords);
    setSelectedFilters(mergePreview.newFilters);
  }, [mergePreview.newKeywords, mergePreview.newFilters]);

  const handleKeywordToggle = (keyword: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(keyword)
        ? prev.filter((k) => k !== keyword)
        : [...prev, keyword]
    );
  };

  const hasChanges =
    selectedKeywords.length > 0 ||
    Object.values(selectedFilters).some(
      (filterValues) => filterValues.length > 0
    );

  const handleApply = () => {
    onSubmit(selectedKeywords, selectedFilters);
    onOpenChange?.(false);
  };

  const handleCancel = () => {
    onOpenChange?.(false);
  };

  return (
    <Modal
      wrapperClassName="max-w-2xl"
      contentClassName="flex flex-col gap-4 px-0"
      title="Apply Taxonomy"
      description="The following data will be added to your conversation"
      onOpenChange={onOpenChange}
      footer={
        <>
          <Button
            variant="outline"
            className="border-none"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button
            onClick={handleApply}
            disabled={!hasChanges}
            loading={isLoading}
          >
            Confirm
          </Button>
        </>
      }
      {...props}
    >
      <div className="flex flex-col gap-4 px-4">
        {!hasChanges ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-neutral-300 text-center">
              No new data to add. This audience definition is already included
              in your conversation.
            </p>
          </div>
        ) : (
          <>
            {mergePreview.newKeywords.length > 0 && (
              <div className="space-y-2">
                <SectionHeader
                  variant="secondary"
                  className="pb-2"
                  labelClassName="text-sm font-medium text-gray-900"
                  label="New Keywords"
                  tooltip="Keywords that will be added from the taxonomy audience"
                  statusText={`${selectedKeywords.length} to add`}
                />
                <ShowMorePanel
                  items={mergePreview.newKeywords}
                  renderItem={(keyword) => (
                    <ActionBadge
                      key={keyword}
                      variant="suggested"
                      selected={
                        selectedKeywords.includes(keyword)
                          ? "to-add"
                          : undefined
                      }
                      className="h-6"
                      onClick={() => handleKeywordToggle(keyword)}
                    >
                      {keyword}
                    </ActionBadge>
                  )}
                />
              </div>
            )}

            {Object.keys(mergePreview.newFilters).length > 0 && (
              <div className="space-y-3">
                <SectionHeader
                  variant="secondary"
                  className="pb-2"
                  labelClassName="text-sm font-medium text-gray-900"
                  label="New Filters"
                  tooltip="Filter values that will be added from the taxonomy audience"
                  statusText={`${Object.keys(mergePreview.newFilters).length} filter${
                    Object.keys(mergePreview.newFilters).length > 1 ? "s" : ""
                  }`}
                />
                <div className="flex flex-wrap gap-2">
                  {Object.entries(mergePreview.newFilters).map(
                    ([filterKey, values]) => (
                      <SingleFilterEditor
                        key={filterKey}
                        schema={{
                          key: filterKey,
                          label: getFilterLabel(filterKey),
                          options: createFilterOptions(filterKey, values),
                        }}
                        value={
                          selectedFilters[filterKey] !== undefined
                            ? selectedFilters[filterKey]
                            : values
                        }
                        onChange={(newValues) =>
                          setSelectedFilters((prev) => ({
                            ...prev,
                            [filterKey]: newValues || [],
                          }))
                        }
                        emptyText="No filters"
                        skipConfirmation
                      />
                    )
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default TaxonomyAudienceMergeDialog;
