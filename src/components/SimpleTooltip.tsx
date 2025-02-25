import {
  TooltipContentProps,
  TooltipProviderProps,
} from "@radix-ui/react-tooltip";
import React from "react";

import { cn } from "@/lib/utils";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./Tooltip";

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
        <TooltipTrigger>{children}</TooltipTrigger>
        <TooltipContent
          side={side}
          className={cn("bg-white font-medium", className)}
        >
          <p>{value}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
