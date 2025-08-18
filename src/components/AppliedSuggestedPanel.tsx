import React, { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import ActionBadge from "./ActionBadge";
import { Input } from "./Input";
import MinimalSelect from "./MinimalSelect";
import { Skeleton } from "./Skeleton";
import Button from "./ui/ShadcnButton";

export interface AppliedSuggestedPanelProps {
  //styling
  appliedControlClassName?: string;
  appliedButtonClassName?: string;
  suggestedButtonClassName?: string;

  // display customization
  sufix?: string;

  // applied items
  applied?: Item[];
  appliedOptions?: Item[];
  appliedDisabled?: boolean;

  // suggested items
  suggested?: Item[];
  suggestedOptions?: Item[];
  suggestedLoading?: boolean;
  suggestedDisabled?: boolean;

  // callbacks
  onAppliedChange?: (applied?: Item[]) => void;
  onSuggestedChange?: (suggested?: Item[]) => void;
}

interface Item {
  label?: string;
  value: string | number;
}

const INITIAL_LIMIT = 30;
const INCREMENT = 50;
const MAX_LIMIT = 500;

const AppliedSuggestedPanel: React.FC<AppliedSuggestedPanelProps> = ({
  appliedControlClassName,
  appliedButtonClassName,
  suggestedButtonClassName,
  sufix,
  applied,
  appliedOptions,
  appliedDisabled,
  suggested,
  suggestedOptions,
  suggestedLoading,
  suggestedDisabled,
  onAppliedChange,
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
        values={applied}
        appliedOptions={appliedOptions}
        appliedDisabled={appliedDisabled}
        onChange={onAppliedChange}
      />
      {!suggestedDisabled && (
        <>
          <hr className="my-0.5 border-t border-neutral-400" />
          <SuggestedSection
            className={suggestedButtonClassName}
            sufix={sufix}
            values={filteredSuggested}
            options={suggestedOptions}
            loading={suggestedLoading}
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
  values: initialValues,
  appliedOptions,
  appliedDisabled,
  onChange,
}: {
  className?: string;
  controlClassName?: string;
  sufix?: string;
  values: Item[] | undefined;
  appliedOptions?: Item[];
  appliedDisabled?: boolean;
  onChange?: (values: Item[] | undefined) => void;
}) => {
  const [visibleCount, setVisibleCount] = useState(30);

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
    return JSON.stringify(values) !== JSON.stringify(initialValues);
  }, [values, initialValues]);

  const handleAdd = (apply: boolean = false) => {
    const hasInputValidValue =
      inputValue.trim() !== "" &&
      !values?.find((item) => item.value === inputValue);

    const newValues = [...(values || [])];
    if (hasInputValidValue) {
      newValues.push({
        value: inputValue,
        label: inputValue,
      });
      setValues?.(newValues);
    }

    setInputValue("");

    if (apply) {
      onChange?.(newValues);
    }
  };

  const handleSelectAdd = (selectedOption: Item) => {
    const newValues = [...(values || [])];
    const alreadyExists = newValues.find(
      (item) => item.value === selectedOption.value
    );

    if (!alreadyExists) {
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

  const displayedItems = useMemo(() => {
    const limitedItems = allDisplayedItems.slice(
      0,
      Math.min(visibleCount, MAX_LIMIT)
    );
    return limitedItems;
  }, [allDisplayedItems, visibleCount]);

  const remainingItems = allDisplayedItems.length - visibleCount;
  const hasMoreKeywords = remainingItems > 0 && visibleCount < MAX_LIMIT;
  const canShowAll = visibleCount > INITIAL_LIMIT && remainingItems > 0 && visibleCount < MAX_LIMIT;
  const canShowLess = visibleCount > INITIAL_LIMIT;

  const handleShowMore = () => {
    setVisibleCount((prev) =>
      Math.min(prev + INCREMENT, allDisplayedItems.length, MAX_LIMIT)
    );
  };

  const handleShowAll = () => {
    setVisibleCount(Math.min(allDisplayedItems.length, MAX_LIMIT));
  };

  const handleShowLess = () => {
    setVisibleCount(INITIAL_LIMIT);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-row items-center justify-between">
        <h3 className="text-p">Applied{sufix && ` ${sufix}`}</h3>
        <Button
          className={cn("text-royal", {
            "opacity-0": !hasPendingChanges && !inputValue,
          })}
          variant="link"
          size="sm"
          onClick={() => handleAdd(true)}
        >
          Apply
        </Button>
      </div>
      {appliedDisabled && !displayedItems.length ? (
        <p className="text-sm text-gray-400">
          No {sufix || "items"} applied yet
        </p>
      ) : (
        <div className="flex gap-1.5 flex-wrap">
          {displayedItems.map((item) => {
            const isNew = !initialValues?.find(
              ({ value }) => value === item.value
            );
            const isToRemove =
              !isNew &&
              values &&
              !values.find(({ value }) => value === item.value);

            return (
              <ActionBadge
                key={item.value}
                variant="applied"
                className={className}
                selected={
                  isToRemove ? "to-remove" : isNew ? "to-add" : undefined
                }
                disabled={appliedDisabled}
                onClick={() => handleToggleItem(item)}
              >
                {item.label || item.value}
              </ActionBadge>
            );
          })}
          {(hasMoreKeywords || canShowAll || canShowLess) && (
            <div className="flex gap-1 mt-1 text-blue-900 ">
              {hasMoreKeywords && (
                <Button variant="link" size="xs" onClick={handleShowMore}>
                  Show more (
                  {Math.min(INCREMENT, allDisplayedItems.length - visibleCount)}{" "}
                  more)
                </Button>
              )}
              {canShowAll && (
                <Button variant="link" size="xs" onClick={handleShowAll}>
                  Show all ({allDisplayedItems.length} total)
                </Button>
              )}
              {canShowLess && (
                <Button variant="link" size="xs" onClick={handleShowLess}>
                  Show less
                </Button>
              )}
            </div>
          )}
        </div>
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
              />
            ) : (
              <Input
                className={cn(
                  "border-none h-7 flex-1 min-w-fit flex-shrink-0",
                  controlClassName
                )}
                placeholder="Add new..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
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

const SuggestedSection = ({
  className,
  placeholder = "No suggestions yet",
  sufix,
  values,
  loading,
  onAdd,
}: {
  className?: string;
  placeholder?: string;
  sufix?: string;
  values: Item[] | undefined;
  options: Item[] | undefined;
  loading?: boolean;
  onAdd?: (value: Item[] | undefined) => void;
}) => {
  const [toAdd, setToAdd] = useState<Item[]>([]);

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

  return (
    <div className="flex flex-col gap-3">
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
      {loading ? (
        <div className="flex gap-1.5 flex-wrap">
          {["w-20", "w-32", "w-24", "w-36", "w-24", "w-28", "w-32", "w-20"].map(
            (width, index) => (
              <Skeleton key={index} className={`h-7 ${width}`} />
            )
          )}
        </div>
      ) : values?.length ? (
        <div className="flex gap-1.5 flex-wrap">
          {values?.map((item) => (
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
              onClick={() => handleClick(item)}
            >
              {item.label || item.value}
            </ActionBadge>
          ))}
        </div>
      ) : (
        <p className="ml-2 text-sm text-gray-400">{placeholder}</p>
      )}
    </div>
  );
};

export default AppliedSuggestedPanel;
