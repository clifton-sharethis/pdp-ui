import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { twMerge } from "tailwind-merge";

import { Check, Pencil } from "lucide-react";
import { Input } from "@/ui/Input";
import useOnClickOutside from "@/hooks/useOnClickOutside";
import IconButton from "./IconButton";
import { toast } from "sonner";

const TitleEditor = ({
  initialValue,
  onSave,
}: {
  initialValue?: string;
  onSave: (newValue: string) => void;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialValue) {
      setValue(initialValue);
    }
  }, [initialValue]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      setTimeout(() => {
        inputRef.current!.focus();
      }, 0);
    }
  }, [isEditing]);

  const handleStartEditing = () => {
    setIsEditing(true);
  };

  const handleStopEditing = () => {
    setIsEditing(false);

    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.value.length > 169) {
      toast.dismiss();
      toast.error("Title cannot be more than 170 characters");
      return;
    }

    setValue(event.target.value);
  };

  const handleCancel = () => {
    setValue(initialValue || "");
    handleStopEditing();
  };

  const handleSave = () => {
    onSave(value);
    handleStopEditing();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === "Enter") {
      handleSave();
    }

    if (event.key === "Escape") {
      handleCancel();
    }
  };

  useOnClickOutside(containerRef, handleCancel);

  return (
    <div className="relative mb-2 pl-2">
      <div
        className="flex cursor-text items-center gap-1"
        ref={containerRef}
        onClick={handleStartEditing}
      >
        {isEditing ? (
          <Input
            ref={inputRef}
            className={twMerge(
              "z-10 h-[32px] w-full border-none bg-transparent p-0 !text-h4 text-left text-elephant transition-all focus:underline focus:outline"
            )}
            value={value}
            onKeyDown={handleInputKeyDown}
            onChange={handleInputChange}
          />
        ) : (
          <h2 className="text-h4 text-left inline">{value}</h2>
        )}

        <IconButton
          className="rounded-lg p-1 text-elephant cursor-pointer remove-from-png"
          onClick={(e) => {
            e.stopPropagation();
            if (isEditing) {
              handleSave();
              return;
            }

            handleStartEditing();
          }}
        >
          {isEditing ? (
            <Check className="h-4 w-4" />
          ) : (
            <Pencil className="h-4 w-4" />
          )}
        </IconButton>
      </div>
    </div>
  );
};

export default TitleEditor;
