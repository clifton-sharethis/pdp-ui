import { Loader2, Users } from "lucide-react";
import React from "react";

import { formatHumanReadableNumber } from "@/lib/valueFormatters";

export interface UsersSizeProps {
  value?: number;
  loading?: boolean;
  iconSize?: number;
}

const UsersSize: React.FC<UsersSizeProps> = ({
  value,
  loading,
  iconSize = 16,
}) => {
  return (
    <div className="flex gap-2 flex-0 items-center">
      {!loading ? (
        <span className="font-semibold">
          {formatHumanReadableNumber(Math.floor(value ?? 0))}
        </span>
      ) : (
        <Loader2 size={iconSize} className="animate-spin" />
      )}
      <Users size={iconSize} className="inline" />
    </div>
  );
};

export default UsersSize;
