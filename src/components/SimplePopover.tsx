import { PopoverProps } from "@radix-ui/react-popover";
import React, { useEffect } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";

export interface SimplePopoverProps extends PopoverProps {
  className?: string;
  align?: "start" | "center" | "end";
  trigger: React.ReactNode;
  children: React.ReactNode;
}

const SimplePopover: React.FC<SimplePopoverProps> = ({
  className,
  align,
  trigger,
  children,
  open,
  ...props
}) => {
  // MARK: stores
  const { setAutoExpandLocked } = useSidebarStore();

  // MARK: effects
  useEffect(function syncAutoExpandLockOnOpenChange() {
    const value = open === true;
    if (!value) {
      setTimeout(() => {
        setAutoExpandLocked(value);
      }, 100); // gives time to click event to not use the new value
    } else {
      setAutoExpandLocked(true);
    }
  }, [open, setAutoExpandLocked]);

  // MARK: render
  return (
    <Popover open={open} {...props}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align={align} className={cn("focus-visible:outline-none", className)}>
        {children}
      </PopoverContent>
    </Popover>
  );
};

export default SimplePopover;
