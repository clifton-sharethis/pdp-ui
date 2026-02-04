import { Sparkles } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

interface EmptyTopicsStateProps {
  className?: string;
}

const EmptyTopicsState: React.FC<EmptyTopicsStateProps> = ({ className }) => {
  // MARK: render
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-8 text-center",
        className
      )}
    >
      <div className="border-2 border-neutral-400 border-dashed rounded-full p-2 mb-4">
        <div className="border-2 border-neutral-400 border-double rounded-full p-6 bg-neutral-600">
          <Sparkles className="w-8 h-8 text-neutral-300" />
        </div>
      </div>

      <h3 className="text-base font-medium text-neutral-200 mb-2">
        No topics generated yet
      </h3>
      <p className="text-sm text-neutral-400 max-w-md">
        Click &quot;Generate Topics&quot; to get AI-powered topic suggestions
        based on your description. Our system will analyze your audience and
        recommend the most relevant topics to expand your reach.
      </p>
    </div>
  );
};

export default EmptyTopicsState;
