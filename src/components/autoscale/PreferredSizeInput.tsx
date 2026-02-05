import { AlertCircle } from "lucide-react";
import React from "react";

import InfoTooltip from "@/components/InfoTooltip";
import { Input } from "@/components/Input";
import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

import { QUICK_SELECT_OPTIONS } from "./constants";

interface PreferredSizeInputProps {
  value: number;
  onChange: (value: number) => void;
  datasourceSize: number;
  currentAudienceSize: number;
  disabled?: boolean;
  className?: string;
}

const PreferredSizeInput: React.FC<PreferredSizeInputProps> = ({
  value,
  onChange,
  datasourceSize,
  currentAudienceSize,
  disabled = false,
  className,
}) => {
  // MARK: memos
  const exceedsDatasource = value > datasourceSize;

  // MARK: handlers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value.replace(/,/g, "");
    const numValue = parseInt(inputValue, 10);

    if (!isNaN(numValue) && numValue >= 0) {
      onChange(numValue);
    } else if (inputValue === "") {
      onChange(0);
    }
  };

  // MARK: render
  return (
    <fieldset className={cn("border-0 p-0", className)}>
      <legend className="text-sm font-medium flex items-center gap-1 pb-2">
        Preferred Audience Size
        <InfoTooltip tooltip="Enter your desired audience size for targeting" />
      </legend>

      <div className="flex flex-row gap-2 items-center">
        <div className="flex gap-1">
          {QUICK_SELECT_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={value === option.value ? "default" : "outline"}
              onClick={() => onChange(option.value)}
              disabled={isButtonDisabled(
                option.value,
                disabled,
                datasourceSize,
                currentAudienceSize
              )}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <div className="flex-1">
          <Input
            type="text"
            value={value.toLocaleString()}
            onChange={handleInputChange}
            disabled={disabled}
            className={cn("w-full", {
              "border-yellow-400 focus:border-yellow-400": exceedsDatasource,
            })}
            placeholder="Enter size..."
          />
        </div>
      </div>

      {exceedsDatasource && (
        <div className="flex items-center gap-1.5 mt-2 text-yellow-600 text-sm">
          <AlertCircle size={14} />
          <span>
            Preferred size exceeds datasource capacity (
            {formatHumanReadableNumber(datasourceSize)}). Please reduce the
            size.
          </span>
        </div>
      )}
    </fieldset>
  );
};

export default PreferredSizeInput;

// MARK: pure functions
function isButtonDisabled(
  buttonValue: number,
  disabled: boolean,
  datasourceSize: number,
  currentAudienceSize: number
) {
  return (
    disabled ||
    buttonValue >= datasourceSize ||
    buttonValue < currentAudienceSize
  );
}
