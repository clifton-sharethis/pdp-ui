import React, { useState } from "react";

import ActionBadge from "@/components/ActionBadge";
import { Input } from "@/components/Input";

interface InstantKeywordsEditorProps {
  keywords: string[];
  onChange: (keywords: string[]) => void;
  prettifier?: (value: React.ReactNode) => React.ReactNode;
}

/**
 * A simple keyword editor component that allows adding and removing keywords.
 * Changes are applied instantly on each action (no explicit apply/cancel buttons).
 */
const InstantKeywordsEditor: React.FC<InstantKeywordsEditorProps> = ({
  keywords,
  onChange,
  prettifier,
}) => {
  const [inputValue, setInputValue] = useState("");

  const handleRemove = (keywordToRemove: string) => {
    const newKeywords = keywords.filter((k) => k !== keywordToRemove);
    onChange(newKeywords);
  };

  const handleAdd = () => {
    const trimmedInput = inputValue.trim();
    if (trimmedInput && !keywords.includes(trimmedInput)) {
      onChange([...keywords, trimmedInput]);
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
        onChange(newKeywords);
        setInputValue("");
      }
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 flex-wrap">
        {keywords.map((keyword) => (
          <ActionBadge
            key={keyword}
            variant="applied"
            prettifier={prettifier}
            onClick={() => handleRemove(keyword)}
          >
            {keyword}
          </ActionBadge>
        ))}
      </div>
      <Input
        className="border-none h-7"
        placeholder="Add new..."
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
      />
    </div>
  );
};

export default InstantKeywordsEditor;
