import { TooltipContentProps } from "@radix-ui/react-tooltip";
import * as React from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/Tooltip";
import { cn } from "@/lib/utils";

export interface StyledTooltipProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  side?: TooltipContentProps["side"];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const StyledTooltip: React.FC<StyledTooltipProps> = ({
  children,
  trigger,
  className,
  side = "bottom",
  open,
  onOpenChange,
}) => {
  return (
    <TooltipProvider delayDuration={300} skipDelayDuration={0}>
      <Tooltip open={open} onOpenChange={onOpenChange} delayDuration={300}>
        <TooltipTrigger asChild>{trigger}</TooltipTrigger>
        <TooltipContent className={cn(className, "p-0")} side={side} asChild>
          <div className="relative overflow-hidden rounded-lg bg-white shadow-xl">
            <div className="absolute inset-0 h-10 bg-royal-100 rounded-t-lg" />

            <div className="relative z-10 mt-1.5 py-3 px-4 text-xs rounded-lg bg-white">
              {children}
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

StyledTooltip.displayName = "StyledTooltip";

export default StyledTooltip;
