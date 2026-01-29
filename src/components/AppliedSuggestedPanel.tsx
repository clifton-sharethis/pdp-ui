import { Info } from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import ActionBadge from "./ActionBadge";
import AsyncSize from "./AsyncSize";
import ExcludedKeywordsSection from "./ExcludedKeywordsSection";
import { Input } from "./Input";
import MinimalSelect from "./MinimalSelect";
import { Skeleton } from "./Skeleton";
import Button from "./ui/ShadcnButton";

const DEFAULT_BADGE_WIDTHS = ["w-20", "w-32", "w-24", "w-36", "w-24", "w-28"];

const BadgeSkeletons: React.FC<{ widths?: string[]; count?: number }> = ({
  widths = DEFAULT_BADGE_WIDTHS,
  count,
}) => {
  const skeletonCount = count ?? widths.length;
  return (
    <div className="flex gap-1.5 flex-wrap">
      {Array.from({ length: skeletonCount }).map((_, index) => (
        <Skeleton
          key={index}
          className={`h-7 ${widths[index % widths.length]}`}
        />
      ))}
    </div>
  );
};

export interface AppliedSuggestedPanelProps {
  //styling
  appliedControlClassName?: string;
  appliedButtonClassName?: string;
  suggestedButtonClassName?: string;

  // display customization
  sufix?: string;
  prettifier?: (value: React.ReactNode) => React.ReactNode;

  // applied items
  applied?: Item[];
  excludedApplied?: Item[];
  appliedOptions?: Item[];
  appliedLoading?: boolean;
  appliedDisabled?: boolean;
  pendingAppliedCount?: number;

  // suggested items
  suggested?: Item[];
  suggestedOptions?: Item[];
  suggestedLoading?: boolean;
  suggestedDisabled?: boolean;
  pendingSuggestedCount?: number;

  // excluded items (0-count keywords)
  excluded?: Item[];

  // keyword sizes
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;

  // callbacks
  onAppliedChange?: (applied?: Item[]) => void;
  onSuggestedChange?: (suggested?: Item[]) => void;
  onClearAll?: () => void;
}

interface Item {
  label?: string;
  value: string | number;
}

const AppliedSuggestedPanel: React.FC<AppliedSuggestedPanelProps> = ({
  appliedControlClassName,
  appliedButtonClassName,
  suggestedButtonClassName,
  sufix,
  prettifier,
  applied,
  excludedApplied,
  appliedOptions,
  appliedLoading,
  appliedDisabled,
  pendingAppliedCount,
  suggested,
  suggestedOptions,
  suggestedLoading,
  suggestedDisabled,
  pendingSuggestedCount,
  excluded,
  keywordSizes,
  loadingSizes,
  onAppliedChange,
  onClearAll,
}) => {
  const handleSuggestedAdd = (selectedItems: Item[] | undefined) => {
    if (!selectedItems?.length) return;

    const selectedItemsFiltered = selectedItems.filter(
      (item) =>
        !applied?.find((appliedItem) => appliedItem.value === item.value)
    );

    onAppliedChange?.([...(applied || []), ...selectedItemsFiltered]);
  };

  const filteredSuggested = useMemo(() => {
    return suggested?.filter(
      (item) =>
        !applied?.find((appliedItem) => appliedItem.value === item.value)
    );
  }, [suggested, applied]);

  return (
    <div className="flex flex-col gap-2">
      <AppliedSection
        className={appliedButtonClassName}
        controlClassName={appliedControlClassName}
        sufix={sufix}
        prettifier={prettifier}
        values={applied}
        excluded={excludedApplied}
        appliedOptions={appliedOptions}
        loading={appliedLoading}
        appliedDisabled={appliedDisabled}
        pendingCount={pendingAppliedCount}
        keywordSizes={keywordSizes}
        loadingSizes={loadingSizes}
        onChange={onAppliedChange}
        onClearAll={onClearAll}
      />
      {!suggestedDisabled && (
        <>
          <hr className="my-0.5 border-t border-neutral-400" />
          <SuggestedSection
            className={suggestedButtonClassName}
            sufix={sufix}
            prettifier={prettifier}
            values={filteredSuggested}
            excluded={excluded}
            options={suggestedOptions}
            loading={suggestedLoading}
            pendingCount={pendingSuggestedCount}
            keywordSizes={keywordSizes}
            loadingSizes={loadingSizes}
            onAdd={handleSuggestedAdd}
          />
        </>
      )}
    </div>
  );
};

const AppliedSection = ({
  className,
  controlClassName,
  sufix,
  prettifier,
  values: initialValues,
  excluded,
  appliedOptions,
  loading,
  appliedDisabled,
  pendingCount,
  keywordSizes,
  loadingSizes,
  onChange,
  onClearAll,
}: {
  className?: string;
  controlClassName?: string;
  sufix?: string;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  values: Item[] | undefined;
  excluded?: Item[];
  appliedOptions?: Item[];
  loading?: boolean;
  appliedDisabled?: boolean;
  pendingCount?: number;
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;
  onChange?: (values: Item[] | undefined) => void;
  onClearAll?: () => void;
}) => {
  const [inputValue, setInputValue] = useState("");
  const [values, setValues] = useState<Item[]>();
  const [canDeleteWithBackspace, setCanDeleteWithBackspace] = useState(false);
  const [hasDelayExpiredOnce, setHasDelayExpiredOnce] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    function refreshValues() {
      setValues(initialValues);
    },
    [initialValues]
  );

  useEffect(
    function enableBackspaceDeletionAfterDelay() {
      if (inputValue === "") {
        if (hasDelayExpiredOnce) {
          // Delay already expired - allow immediate deletion
          setCanDeleteWithBackspace(true);
        } else {
          // First time empty - start delay to prevent accidental deletion
          setCanDeleteWithBackspace(false);
          timerRef.current = setTimeout(() => {
            setCanDeleteWithBackspace(true);
            setHasDelayExpiredOnce(true);
          }, 500);
        }
      } else {
        // User is typing - reset everything
        setCanDeleteWithBackspace(false);
        setHasDelayExpiredOnce(false);
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      }

      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    },
    [inputValue, hasDelayExpiredOnce]
  );

  const hasPendingChanges = useMemo(() => {
    const currentValues = new Set(values?.map((item) => item.value) || []);
    const initialValuesSet = new Set(
      initialValues?.map((item) => item.value) || []
    );

    if (currentValues.size !== initialValuesSet.size) {
      return true;
    }

    for (const value of currentValues) {
      if (!initialValuesSet.has(value)) {
        return true;
      }
    }

    return false;
  }, [values, initialValues]);

  const checkDuplicate = (
    newItem: string | number,
    existingItems: Item[]
  ): boolean => {
    const prettifiedNew = prettifier
      ? String(prettifier(newItem)).toLowerCase()
      : String(newItem).toLowerCase();

    return existingItems.some((item) => {
      const prettifiedExisting = prettifier
        ? String(prettifier(item.label || item.value)).toLowerCase()
        : String(item.label || item.value).toLowerCase();
      return prettifiedNew === prettifiedExisting;
    });
  };

  const handleAdd = (apply: boolean = false) => {
    const trimmedInput = inputValue.trim();
    const newValues = [...(values || [])];

    if (trimmedInput !== "") {
      const isDuplicate = checkDuplicate(trimmedInput, values || []);

      if (!isDuplicate) {
        newValues.push({
          value: inputValue,
          label: inputValue,
        });
        setValues?.(newValues);
      }
      setInputValue("");
    }

    if (apply) {
      onChange?.(newValues);
    }
  };

  const handleSelectAdd = (selectedOption: Item) => {
    const newValues = [...(values || [])];
    const isDuplicate = checkDuplicate(
      selectedOption.label || selectedOption.value,
      newValues
    );

    if (!isDuplicate) {
      newValues.push({
        ...selectedOption,
        value: selectedOption.value,
      });
      setValues?.(newValues);
      onChange?.(newValues);
    }
  };

  const handleToggleItem = (item: Item) => {
    const isNew = !initialValues?.find(({ value }) => value === item.value);
    const isToRemove =
      !isNew && !values?.find(({ value }) => value === item.value);

    if (isNew) {
      const withoutClickedItem = values?.filter(
        ({ value }) => item.value !== value
      );
      setValues?.(withoutClickedItem);
    } else if (isToRemove) {
      setValues?.([...(values || []), item]);
    } else {
      const withoutClickedItem = values?.filter(
        ({ value }) => item.value !== value
      );
      setValues?.(withoutClickedItem);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData("text");

    if (pastedText.includes(",")) {
      e.preventDefault();

      const pastedKeywords = pastedText
        .split(",")
        .map((keyword) => keyword.trim())
        .filter((keyword) => keyword.length > 0);

      if (pastedKeywords.length > 0) {
        const newValues = [...(values || [])];
        let addedCount = 0;

        pastedKeywords.forEach((keyword) => {
          const isDuplicate = checkDuplicate(keyword, newValues);
          if (!isDuplicate) {
            newValues.push({
              value: keyword,
              label: keyword,
            });
            addedCount++;
          }
        });

        if (addedCount > 0) {
          setValues(newValues);
          onChange?.(newValues);
          setInputValue("");
        }
      }
    }
  };

  const availableOptions = useMemo(() => {
    if (!appliedOptions) return undefined;

    return appliedOptions.filter(
      (option) =>
        !values?.find((item) => item.value === option.value) &&
        !initialValues?.find((item) => item.value === option.value)
    );
  }, [appliedOptions, values, initialValues]);

  const allDisplayedItems = useMemo(() => {
    return [...(initialValues || []), ...(values || [])].filter(
      (item, index, self) =>
        index === self.findIndex((t) => t.value === item.value)
    );
  }, [initialValues, values]);

  return (
    <div className="flex flex-col gap-2 select-none pr-1">
      <div className="flex flex-row items-start justify-between gap-2">
        <h3 className="text-p">Applied{sufix && ` ${sufix}`}</h3>
        <div className="flex flex-row items-center gap-3">
          {(onClearAll || allDisplayedItems.length) && (
            <Button
              className="text-royal p-0"
              variant="link"
              size="sm"
              onClick={onClearAll}
            >
              Clear All
            </Button>
          )}
          {(hasPendingChanges || inputValue) && (
            <Button
              className="text-royal p-0"
              variant="link"
              size="sm"
              onClick={() => handleAdd(true)}
            >
              Apply
            </Button>
          )}
        </div>
      </div>
      {loading && !allDisplayedItems.length ? (
        <BadgeSkeletons />
      ) : appliedDisabled && !allDisplayedItems.length ? (
        <p className="text-sm text-gray-400">
          No {sufix || "items"} applied yet
        </p>
      ) : (
        <>
          <div className="flex gap-1.5 flex-wrap">
            {allDisplayedItems.map((item) => {
              const isNew = !initialValues?.find(
                ({ value }) => value === item.value
              );
              const isToRemove =
                !isNew &&
                values &&
                !values.find(({ value }) => value === item.value);

              const keywordValue = String(item.value);
              const size = keywordSizes?.[keywordValue];

              return (
                <ActionBadge
                  key={item.value}
                  variant="applied"
                  className={className}
                  selected={
                    isToRemove ? "to-remove" : isNew ? "to-add" : undefined
                  }
                  disabled={appliedDisabled}
                  prettifier={prettifier}
                  suffix={<AsyncSize size={size} loading={loadingSizes} />}
                  onClick={() => handleToggleItem(item)}
                >
                  {item.label || item.value}
                </ActionBadge>
              );
            })}
            {/* Show skeletons for pending keywords */}
            {!!pendingCount &&
              Array.from({ length: pendingCount }).map((_, index) => (
                <Skeleton
                  key={`pending-${index}`}
                  className={`h-7 ${DEFAULT_BADGE_WIDTHS[index % DEFAULT_BADGE_WIDTHS.length]}`}
                />
              ))}
          </div>
          {excluded && excluded.length > 0 && (
            <ExcludedKeywordsSection
              excluded={excluded}
              prettifier={prettifier}
              keywordSizes={keywordSizes}
              loadingSizes={loadingSizes}
              onClearAll={() => {
                const excludedValues = new Set(
                  excluded.map((item) => item.value)
                );
                const remaining = initialValues?.filter(
                  (item) => !excludedValues.has(item.value)
                );
                onChange?.(remaining);
              }}
            />
          )}
        </>
      )}
      <div className="flex gap-1.5 flex-wrap">
        {!appliedDisabled && (
          <>
            {availableOptions ? (
              <MinimalSelect
                className={cn(
                  "flex-1 min-w-fit flex-shrink-0",
                  controlClassName
                )}
                placeholder="Add new..."
                options={availableOptions}
                onSelect={handleSelectAdd}
                bordered
              />
            ) : (
              <Input
                className={cn(
                  "h-7 flex-1 min-w-fit flex-shrink-0",
                  controlClassName
                )}
                placeholder="Add new..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const shouldApply =
                      inputValue.trim() === "" && hasPendingChanges;
                    handleAdd(shouldApply);
                  }
                  if (
                    e.key === "Backspace" &&
                    inputValue === "" &&
                    values?.length
                  ) {
                    if (canDeleteWithBackspace) {
                      e.preventDefault();
                      handleToggleItem(values.slice(-1)[0]);
                    } else if (!hasDelayExpiredOnce) {
                      // Restart timer when backspace pressed before delay expires
                      if (timerRef.current) {
                        clearTimeout(timerRef.current);
                      }
                      timerRef.current = setTimeout(() => {
                        setCanDeleteWithBackspace(true);
                        setHasDelayExpiredOnce(true);
                      }, 500);
                    }
                  }
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

const TooNicheEmptyState: React.FC = () => (
  <div className="flex flex-col items-center justify-center gap-3 py-6 px-4 text-center">
    <Info size={40} className="text-neutral-300" />
    <div className="max-w-sm">
      <h4 className="text-sm font-semibold text-neutral-200 mb-1">
        Insufficient Data Signals
      </h4>
      <p className="text-sm text-neutral-300">
        We don't have enough signals in our data related to this topic. Try
        broadening your topic or using more general terms.
      </p>
    </div>
  </div>
);


const SuggestedSection = ({
  className,
  placeholder = "No suggestions yet",
  sufix,
  prettifier,
  values,
  excluded,
  loading,
  pendingCount,
  keywordSizes,
  loadingSizes,
  onAdd,
}: {
  className?: string;
  placeholder?: string;
  sufix?: string;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  values: Item[] | undefined;
  excluded?: Item[];
  options: Item[] | undefined;
  loading?: boolean;
  pendingCount?: number;
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;
  onAdd?: (value: Item[] | undefined) => void;
}) => {
  const [toAdd, setToAdd] = useState<Item[]>([]);
  const [excludedHidden, setExcludedHidden] = useState(false);

  const handleApply = () => {
    onAdd?.(toAdd);
    setToAdd([]);
  };

  const handleClick = (item: Item) => {
    if (toAdd.find((toAddItem) => toAddItem.value === item.value)) {
      setToAdd(toAdd.filter((toAddItem) => toAddItem.value !== item.value));
    } else {
      setToAdd([...toAdd, item]);
    }
  };

  const visibleExcluded = excludedHidden ? undefined : excluded;

  return (
    <div className="flex flex-col gap-3 select-none">
      <div className="flex flex-row items-center justify-between">
        <h3 className="text-p">Similar suggested {sufix && ` ${sufix}`}</h3>
        <Button
          className={cn("text-royal", {
            "opacity-0": !toAdd?.length,
          })}
          variant="link"
          size="sm"
          onClick={handleApply}
        >
          Apply
        </Button>
      </div>
      {loading && !values?.length ? (
        <BadgeSkeletons
          widths={["w-20", "w-32", "w-24", "w-36", "w-24", "w-28", "w-32", "w-20"]}
        />
      ) : values?.length ? (
        // Case A: Has valid keywords
        <>
          <div className="flex gap-1.5 flex-wrap">
            {values.map((item) => {
              const keywordValue = String(item.value);
              const size = keywordSizes?.[keywordValue];

              return (
                <ActionBadge
                  key={item.value}
                  variant="suggested"
                  selected={
                    toAdd.find((toAddItem) => toAddItem.value === item.value)
                      ? "to-add"
                      : undefined
                  }
                  disabled={loading}
                  className={className}
                  prettifier={prettifier}
                  suffix={<AsyncSize size={size} loading={loadingSizes} />}
                  onClick={() => handleClick(item)}
                >
                  {item.label || item.value}
                </ActionBadge>
              );
            })}
            {/* Show skeletons for pending keywords */}
            {!!pendingCount &&
              Array.from({ length: pendingCount }).map((_, index) => (
                <Skeleton
                  key={`pending-${index}`}
                  className={`h-7 ${DEFAULT_BADGE_WIDTHS[index % DEFAULT_BADGE_WIDTHS.length]}`}
                />
              ))}
          </div>
          {visibleExcluded && visibleExcluded.length > 0 && (
            <ExcludedKeywordsSection
              excluded={visibleExcluded}
              prettifier={prettifier}
              keywordSizes={keywordSizes}
              loadingSizes={loadingSizes}
              onClearAll={() => setExcludedHidden(true)}
            />
          )}
        </>
      ) : pendingCount ? (
        // Case: Only pending keywords (sizes still loading)
        <div className="flex gap-1.5 flex-wrap">
          {Array.from({ length: pendingCount }).map((_, index) => (
            <Skeleton
              key={`pending-${index}`}
              className={`h-7 ${DEFAULT_BADGE_WIDTHS[index % DEFAULT_BADGE_WIDTHS.length]}`}
            />
          ))}
        </div>
      ) : visibleExcluded && visibleExcluded.length > 0 ? (
        // Case B: All keywords have 0 users
        <>
          <TooNicheEmptyState />
          <ExcludedKeywordsSection
            excluded={visibleExcluded}
            prettifier={prettifier}
            keywordSizes={keywordSizes}
            loadingSizes={loadingSizes}
            onClearAll={() => setExcludedHidden(true)}
          />
        </>
      ) : (
        <p className="ml-2 text-sm text-gray-400">{placeholder}</p>
      )}
    </div>
  );
};

export default AppliedSuggestedPanel;
