import React, { useMemo, useState } from "react";

import ActionBadge from "@/components/ActionBadge";
import AsyncSize from "@/components/AsyncSize";
import { Input } from "@/components/Input";
import MinimalSelect, { Option } from "@/components/MinimalSelect";
import { cn } from "@/lib/utils";

export interface KeywordItem {
  label: string;
  value: string;
}

export type KeywordValue = string | KeywordItem;

interface InstantKeywordsEditorProps {
  keywords: KeywordValue[];
  keywordMetadata?: Record<string, { selected: "to-add" | "to-remove" }>;
  onChange?: (keywords: KeywordValue[]) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  disabled?: boolean;
  readOnly?: boolean;
  hideAddNew?: boolean;
  options?: Option[];
  className?: string;
  addNewWrapperClassName?: string;
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;
  customAddNew?: React.ReactNode;
}

/**
 * A simple keyword editor component that allows adding and removing keywords.
 * Changes are applied instantly on each action (no explicit apply/cancel buttons).
 */
const InstantKeywordsEditor: React.FC<InstantKeywordsEditorProps> = ({
  keywords,
  onChange,
  prettifier,
  disabled = false,
  readOnly = false,
  hideAddNew = false,
  options,
  className,
  addNewWrapperClassName,
  keywordSizes,
  loadingSizes = false,
  customAddNew,
  keywordMetadata,
}) => {
  const [inputValue, setInputValue] = useState("");
  const isInteractive = !disabled && !readOnly;

  // Helper to get value from KeywordValue
  const getValue = (item: KeywordValue): string => {
    return typeof item === "string" ? item : item.value;
  };

  // Helper to get label from KeywordValue
  const getLabel = (item: KeywordValue): string => {
    return typeof item === "string" ? item : item.label;
  };

  const availableOptions = useMemo(() => {
    if (!options) return undefined;
    const keywordValues = keywords.map(getValue);
    return options.filter(
      (option) => !keywordValues.includes(String(option.value))
    );
  }, [options, keywords]);

  const handleRemove = (keywordToRemove: KeywordValue) => {
    const valueToRemove = getValue(keywordToRemove);
    const newKeywords = keywords.filter((k) => getValue(k) !== valueToRemove);
    onChange?.(newKeywords);
  };

  const handleAdd = () => {
    const trimmedInput = inputValue.trim();
    const keywordValues = keywords.map(getValue);
    if (trimmedInput && !keywordValues.includes(trimmedInput)) {
      onChange?.([...keywords, trimmedInput]);
      setInputValue("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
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
        const newKeywords = [...keywords];
        const keywordValues = keywords.map(getValue);
        pastedKeywords.forEach((keyword) => {
          if (!keywordValues.includes(keyword)) {
            newKeywords.push(keyword);
          }
        });
        onChange?.(newKeywords);
        setInputValue("");
      }
    }
  };

  const handleSelectOption = (option: Option) => {
    const newValue = String(option.value);
    const keywordValues = keywords.map(getValue);
    if (!keywordValues.includes(newValue)) {
      onChange?.([...keywords, newValue]);
    }
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="flex gap-2 flex-wrap">
          {keywords.map((keyword) => {
            const value = getValue(keyword);
            const label = getLabel(keyword);
            const size = keywordSizes?.[value];
            const metadata = keywordMetadata?.[value];

            return (
              <ActionBadge
                key={value}
                variant="applied"
                selected={metadata?.selected}
                prettifier={prettifier}
                onClick={
                  isInteractive ? () => handleRemove(keyword) : undefined
                }
                disabled={disabled}
                readOnly={readOnly}
                suffix={<AsyncSize size={size} loading={loadingSizes} />}
              >
                {label}
              </ActionBadge>
            );
          })}
        </div>
      </div>
      {isInteractive && !hideAddNew && (
        <div className={cn("flex-shrink-0 pt-2", addNewWrapperClassName)}>
          {customAddNew ? (
            customAddNew
          ) : availableOptions ? (
            <MinimalSelect
              placeholder="Add new..."
              options={availableOptions}
              onSelect={handleSelectOption}
              bordered
            />
          ) : (
            <Input
              className="h-7"
              placeholder="Add new..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default InstantKeywordsEditor;
