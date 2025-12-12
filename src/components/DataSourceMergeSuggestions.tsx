import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Loader2 } from "lucide-react";
import React, { useMemo, useState } from "react";

import MergeSuggestionsLayout from "@/components/MergeSuggestionsLayout";
import Button from "@/components/ui/ShadcnButton";
import { API } from "@/lib/services/api";
import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";
import { ActionDelta, DataSourceSuggestion } from "@/models/HistoryItem/Common";
import { useUserStore } from "@/stores/use-user-store";

export interface DataSourceMergeSuggestionsProps {
  delta?: ActionDelta;
  onDataSourceSelect?: (dataSourceId: string | undefined) => void;
}

/**
 * Displays datasource merge suggestions with additions and preview.
 */
const DataSourceMergeSuggestions: React.FC<DataSourceMergeSuggestionsProps> = ({
  delta = {},
  onDataSourceSelect,
}) => {
  // MARK: stores
  const { currentOrganization } = useUserStore();

  // MARK: state
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<
    string | undefined
  >();

  // MARK: memos
  const currentAdditions = useMemo(
    () => (delta.additions as DataSourceSuggestion[]) || [],
    [delta.additions]
  );

  const hasAdditions = useMemo(
    () => currentAdditions.length > 0,
    [currentAdditions]
  );

  const selectedSuggestion = useMemo(() => {
    const suggestion = currentAdditions.find(
      (s) => s._id === selectedSuggestionId
    );
    return suggestion;
  }, [currentAdditions, selectedSuggestionId]);

  const hasPreview = useMemo(
    () => !!selectedSuggestionId,
    [selectedSuggestionId]
  );

  // MARK: queries
  const datasourceSizeQuery = useQuery({
    queryKey: [
      "datasourceSize",
      currentOrganization?._id,
      selectedSuggestion?._id,
    ],
    queryFn: () =>
      API.getDatasourceSize(currentOrganization!._id, selectedSuggestion!._id),
    enabled: !!(selectedSuggestion?._id && currentOrganization?._id),
  });

  // MARK: handlers
  const handleSuggestionSelect = (suggestionId: string) => {
    setSelectedSuggestionId(suggestionId);
    onDataSourceSelect?.(suggestionId);
  };

  // MARK: render
  return (
    <MergeSuggestionsLayout
      hasAdditions={hasAdditions}
      hasRemovals={false}
      hasPreview={hasPreview}
      additionsCount={currentAdditions.length}
      previewCount={hasPreview ? 1 : 0}
      additionsLabel="Suggested"
      additions={
        <>
          <div className="flex flex-col gap-1 items-start">
            {currentAdditions.map((suggestion) => (
              <Button
                key={suggestion._id}
                variant="ghost"
                className={cn(
                  "justify-start w-fit",
                  selectedSuggestionId === suggestion._id && "bg-accent"
                )}
                onClick={() => handleSuggestionSelect(suggestion._id)}
              >
                {suggestion.name}
              </Button>
            ))}
          </div>
        </>
      }
      preview={
        !selectedSuggestionId ? (
          <div className="text-sm text-neutral-300 px-2">
            Select a suggestion to see preview
          </div>
        ) : !selectedSuggestion ? (
          <div className="text-sm text-red-400 px-2">
            Error: Selected datasource not found in suggestions.
          </div>
        ) : (
          <div className="flex flex-col gap-3 px-2">
            {/* Datasource Name (Title) */}
            <div className="text-base font-medium text-royal-50">
              {selectedSuggestion.name}
            </div>

            <div className="text-sm text-royal-50 flex items-center gap-3">
              {/* Size */}
              <span className="flex items-center gap-1">
                <span>Size:</span>
                {datasourceSizeQuery.isLoading ? (
                  <Loader2 className="inline w-3 h-3 animate-spin" />
                ) : datasourceSizeQuery.isError ? (
                  <span className="text-red-400">Error</span>
                ) : (
                  <span className="font-medium border-r border-r-royal-50 pr-4">
                    {formatHumanReadableNumber(
                      datasourceSizeQuery.data?.value || 0
                    )}
                  </span>
                )}
              </span>

              {/* Created At */}
              <span className="flex items-center gap-1">
                <span>Created:</span>
                <span className="font-medium">
                  {dayjs(selectedSuggestion.createdAt).format("MMM D, YYYY")}
                </span>
              </span>
            </div>

            {/* Description (if available) */}
            {selectedSuggestion.description && (
              <div className="text-sm text-royal-100">
                {selectedSuggestion.description}
              </div>
            )}
          </div>
        )
      }
    />
  );
};

export default DataSourceMergeSuggestions;
