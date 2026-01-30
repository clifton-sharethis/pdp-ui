import { Loader2 } from "lucide-react";
import React from "react";

import { formatHumanReadableNumber } from "@/lib/valueFormatters";

interface AsyncSizeProps {
  size?: number;
  loading?: boolean;
}

/**
 * Displays a numeric size value with loading state.
 * Shows a loading spinner while fetching, then displays the formatted number.
 */
const AsyncSize: React.FC<AsyncSizeProps> = ({ size, loading }) => {
  if (loading) {
    return <Loader2 size={12} className="animate-spin text-gray-500" />;
  }

  if (size !== undefined) {
    return (
      <span className="text-xs text-gray-500">
        {formatHumanReadableNumber(size)}
      </span>
    );
  }

  return null;
};

export default AsyncSize;
