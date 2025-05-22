import { Plus, X } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

interface PredictorTagProps {
  text: string;
  onChange: () => void;
  className?: string;
  isSuggested?: boolean;
}

const PredictorTag: React.FC<PredictorTagProps> = ({
  text,
  onChange,
  className,
  isSuggested = false,
}) => {
  return (
    <div onClick={onChange} className={cn(className)}>
      {text}
      {isSuggested ? (
          <Plus className="w-4 h-4 cursor-pointer text-gray-500" />
        ) : (
          <X className="w-4 h-4 cursor-pointer text-gray-500" />
        )}
    </div>
  );
};

export default PredictorTag;
