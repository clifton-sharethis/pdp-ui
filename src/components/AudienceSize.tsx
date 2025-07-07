import { Loader2, Users } from "lucide-react";
import React from "react";

import useAudienceSize from "@/hooks/useAudienceSize";
import { formatHumanReadableNumber } from "@/lib/valueFormatters";

const AudienceSize: React.FC<{ iconSize?: number; percentage?: number }> = ({
  iconSize = 16,
  percentage = 100,
}) => {
  const { size, isSizeError } = useAudienceSize();

  return (
    !isSizeError && (
      <div className="flex gap-2 flex-0 items-center">
        {size?.value !== undefined ? (
          <span className="font-semibold">
            {formatHumanReadableNumber(
              Math.floor(size.value * (percentage / 100))
            )}
          </span>
        ) : (
          <Loader2 size={iconSize} className="animate-spin" />
        )}
        <Users size={iconSize} className="inline" />
      </div>
    )
  );
};

export default AudienceSize;
