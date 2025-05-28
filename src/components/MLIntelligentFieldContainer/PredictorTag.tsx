import { Plus, X } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

interface PredictorTagProps {
  text: string;
  onChange: (value: string) => void;
  className?: string;
  isSuggested?: boolean;
  format?: (value: string) => string;
}

const PredictorTag: React.FC<PredictorTagProps> = ({
  text,
  onChange,
  className,
  isSuggested = false,
  format,
}) => {
  return (
    <div
      className={cn(
        "flex items-center min-h-[28px] max-w-full overflow-hidden whitespace-nowrap text-ellipsis",
        className
      )}
    >
      <span className="truncate">{format ? format(text): text}</span>
      {isSuggested ? (
        <Plus  onClick={() => {onChange(text)}} className="w-4 h-4 cursor-pointer text-gray-500" />
      ) : (
        <X   onClick={() => {onChange(text)}} className="w-4 h-4 cursor-pointer text-gray-500" />
      )}
    </div>
  );
};

export default PredictorTag;
