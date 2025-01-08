import React from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./Tooltip";
import { cn } from "../lib/utils";
import {
  TooltipContentProps,
  TooltipProviderProps,
} from "@radix-ui/react-tooltip";

type Props = {
  children: React.ReactNode;
  value: string;
  className?: string;
  delayDuration?: TooltipProviderProps["delayDuration"];
  side?: TooltipContentProps["side"];
};

export default function SimpleTooltip({
  children,
  value,
  className,
  delayDuration = 0,
  side = "top",
}: Props) {
  return (
    <TooltipProvider delayDuration={delayDuration}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side={side} className={cn("bg-white", className)}>
          <p>{value}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
