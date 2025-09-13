import { Check, Pencil } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

import useOnClickOutside from "@/hooks/useOnClickOutside";

import DynamicInput from "./DynamicInput";
import IconButton from "./IconButton";

const DescriptionEditor = ({
  initialValue,
  onSave,
  disabled = false,
}: {
  initialValue?: string;
  onSave: (newValue: string) => void;
  disabled?: boolean;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialValue) {
      setValue(initialValue);
    }
  }, [initialValue]);

  const handleStartEditing = () => {
    setIsEditing(true);
  };

  useEffect(() => {
    if (isEditing && inputRef.current) {
      setTimeout(() => {
        inputRef.current!.focus();
        inputRef.current!.setSelectionRange(0, inputRef.current!.value.length);
      }, 0);
    }
  }, [isEditing]);

  const handleStopEditing = () => {
    setIsEditing(false);

    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleInputChange = (event: any) => {
    if (event.target.value.length > 329) {
      toast.dismiss();
      toast.error("Description cannot be more than 330 characters");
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

  const handleInputKeyDown = (event: any) => {
    event.stopPropagation();
    if (event.key === "Enter" && !event.shiftKey) {
      handleSave();
    }

    if (event.key === "Escape") {
      handleCancel();
    }
  };

  useOnClickOutside(containerRef, handleCancel);

  return (
    <div
      className={twMerge("flex items-center gap-1 mb-2 pl-2", disabled ? "" : "cursor-text")}
      onClick={disabled ? undefined : handleStartEditing}
      ref={containerRef}
    >
      {isEditing ? (
        <DynamicInput
          ref={inputRef}
          className={twMerge(
            "z-10 border-none bg-transparent p-0 !text-p text-left transition-all focus:outline"
          )}
          value={value}
          onKeyDown={handleInputKeyDown}
          onChange={handleInputChange}
        />
      ) : (
        <p className="text-p">{value || "Add a description"}</p>
      )}

      <IconButton
        className={twMerge(
          "rounded-lg p-1 remove-from-png",
          disabled ? "text-gray-400 cursor-not-allowed" : "text-elephant cursor-pointer"
        )}
        onClick={disabled ? undefined : (e) => {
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
  );
};

export default DescriptionEditor;
