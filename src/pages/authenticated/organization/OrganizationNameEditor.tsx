import { Pencil } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { twMerge } from "tailwind-merge";

import { Input } from "@/components/Input";
import useOnClickOutside from "@/hooks/useOnClickOutside";

interface OrganizationNameEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const OrganizationNameEditor: React.FC<OrganizationNameEditorProps> = ({
  value,
  onChange,
  disabled,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(value);
  const [inputWidth, setInputWidth] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setName(value);
  }, [value]);

  const handleStartEditing = () => {
    setIsEditing(true);

    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  };

  const handleStopEditing = () => {
    setIsEditing(false);

    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleSaveName = async () => {
    onChange?.(name);
    handleStopEditing();
  };

  const handleCancel = () => {
    handleStopEditing();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === "Enter") {
      handleSaveName();
    }

    if (event.key === "Escape") {
      handleCancel();
    }
  };

  useEffect(() => {
    // Calculate size of input value based on name
    if (sizeRef.current && inputRef.current) {
      const size = sizeRef.current.getBoundingClientRect().width;
      if (size < 180) {
        setInputWidth(size);
      }
    }
  }, [name]);

  useOnClickOutside(containerRef, handleCancel);

  return (
    <div className="relative text-neutral-white">
      <span
        ref={sizeRef}
        className="invisible absolute top-[-999px] left-[-999px] whitespace-pre text-lg font-semibold"
      >
        {name}
      </span>
      <div
        className="flex cursor-text items-center gap-2"
        onClick={handleStartEditing}
        ref={containerRef}
      >
        <Input
          ref={inputRef}
          style={{
            minWidth: isEditing ? "160px" : "0px",
            width: inputWidth + (isEditing ? 16 : 0),
          }}
          className={twMerge(
            "z-10 h-[32px] border-none bg-transparent p-0 !text-lg font-semibold text-white transition-all focus:underline focus:outline focus:ring-offset-royal-50"
          )}
          value={name}
          onKeyDown={handleInputKeyDown}
          onChange={handleInputChange}
          disabled={disabled}
        />

        <div
          className="absolute top-[3px] left-0 z-0 grid overflow-hidden transition-[grid-template-columns]"
          style={{
            gridTemplateColumns: name.length === 0 ? "160px" : "0px",
          }}
        >
          <span className="pointer-events-none whitespace-pre text-lg font-semibold text-gray-400">
            {name}
          </span>
        </div>

        {!disabled && (
          <button
            className="rounded-lg p-2 text-elephant hover:bg-royal-50"
            onClick={isEditing ? handleSaveName : handleStartEditing}
          >
            {/* {isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : isEditing ? (
            <Check className="h-4 w-4" />
          ) : ( */}
            <Pencil className="h-4 w-4" />
            {/* )} */}
          </button>
        )}
      </div>
    </div>
  );
};

export default OrganizationNameEditor;
