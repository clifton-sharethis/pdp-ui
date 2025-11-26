import { Loader2 } from "lucide-react";
import React, { useMemo, useState } from "react";

import ActionBadge from "@/components/ActionBadge";
import { Input } from "@/components/Input";
import MinimalSelect, { Option } from "@/components/MinimalSelect";
import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

interface InstantKeywordsEditorProps {
  keywords: string[];
  onChange?: (keywords: string[]) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
  disabled?: boolean;
  readOnly?: boolean;
  hideAddNew?: boolean;
  options?: Option[];
  className?: string;
  addNewWrapperClassName?: string;
  keywordSizes?: Record<string, number>;
  loadingSizes?: boolean;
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
}) => {
  console.log(addNewWrapperClassName);
  const [inputValue, setInputValue] = useState("");
  const isInteractive = !disabled && !readOnly;

  const availableOptions = useMemo(() => {
    if (!options) return undefined;
    return options.filter((option) => !keywords.includes(String(option.value)));
  }, [options, keywords]);

  const handleRemove = (keywordToRemove: string) => {
    const newKeywords = keywords.filter((k) => k !== keywordToRemove);
    onChange?.(newKeywords);
  };

  const handleAdd = () => {
    const trimmedInput = inputValue.trim();
    if (trimmedInput && !keywords.includes(trimmedInput)) {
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
        pastedKeywords.forEach((keyword) => {
          if (!newKeywords.includes(keyword)) {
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
    if (!keywords.includes(newValue)) {
      onChange?.([...keywords, newValue]);
    }
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="flex gap-2 flex-wrap">
          {keywords.map((keyword) => {
            const size = keywordSizes?.[keyword];
            const suffix = loadingSizes ? (
              <Loader2 size={12} className="animate-spin text-gray-500" />
            ) : size !== undefined ? (
              <span className="text-xs text-gray-500">
                {formatHumanReadableNumber(size)}
              </span>
            ) : null;

            return (
              <ActionBadge
                key={keyword}
                variant="applied"
                prettifier={prettifier}
                onClick={isInteractive ? () => handleRemove(keyword) : undefined}
                disabled={disabled}
                readOnly={readOnly}
                suffix={suffix}
              >
                {keyword}
              </ActionBadge>
            );
          })}
        </div>
      </div>
      {isInteractive && !hideAddNew && (
        <div className={cn("flex-shrink-0 pt-2", addNewWrapperClassName)}>
          {availableOptions ? (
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
