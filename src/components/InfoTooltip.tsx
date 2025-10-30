import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

import SimpleTooltip from "./SimpleTooltip";

const InfoTooltip = ({
  className,
  tooltip,
  size = "md",
}: {
  className?: string;
  tooltip: string;
  size?: "md" | "sm";
}) => {
  return (
    <SimpleTooltip value={tooltip} side="right">
      <Info
        size={size === "md" ? 16 : 14}
        className={cn("cursor-help", className)}
      />
    </SimpleTooltip>
  );
};

export default InfoTooltip;
