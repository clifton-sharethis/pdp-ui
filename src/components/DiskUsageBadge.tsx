import prettyBytes from "pretty-bytes";
import React from "react";

import { cn } from "@/lib/utils";

import { Badge } from "./Badge";

interface StorageUsageBadgeProps {
  usedBytes: number | null;
  totalBytes?: number;
}

const StorageUsageBadge: React.FC<StorageUsageBadgeProps> = ({
  usedBytes,
  totalBytes,
}) => {
  const freeBytes = usedBytes && totalBytes ? totalBytes - usedBytes : null;

  console.log({
    usedBytes,
    totalBytes,
    freeBytes,
  });

  return (
    <Badge className="flex flex-row items-center gap-4 py-1.5" variant="gray">
      <div className="flex flex-row items-center gap-3">
        <StorageItem type="used" value={usedBytes} total={totalBytes} />
        {freeBytes && (
          <StorageItem type="free" value={freeBytes} total={totalBytes} />
        )}
        {totalBytes && (
          <StorageItem type="total" value={totalBytes} total={totalBytes} />
        )}
      </div>
    </Badge>
  );
};
const StorageItem = ({
  type,
  value,
  total,
}: {
  type: "used" | "free" | "total";
  value: number | null;
  total?: number;
}) => {
  const bytesFormatted = value !== null ? prettyBytes(value) : "???";
  const percentage = total && value ? (value / total) * 100 : null;

  return (
    <div className="flex items-center gap-1">
      <div
        className={cn("w-3 h-3 rounded-full", {
          "bg-yellow-500": type === "used",
          "bg-green-500": type === "free",
          "bg-gray-500": type === "total",
        })}
      />
      <div className="flex items-center gap-1">
        {type !== "total" ? (
          <span>
            {percentage !== null ? `${Number(percentage.toFixed(2))}% ` : ""}
            <span className="text-2xs font-normal">
              {percentage !== null ? "| " : ""}
              {bytesFormatted} {type}
            </span>
          </span>
        ) : (
          <span>
            {bytesFormatted} <span className="font-normal">{type}</span>
          </span>
        )}
      </div>
    </div>
  );
};
export default StorageUsageBadge;
