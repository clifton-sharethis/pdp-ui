import { PopoverProps } from "@radix-ui/react-popover";
import React, { useEffect } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/Popover";
import { useSidebarStore } from "@/stores/use-sidebar-store";

export interface SimplePopoverProps extends PopoverProps {
  className?: string;
  trigger: React.ReactNode;
  children: React.ReactNode;
}

const SimplePopover: React.FC<SimplePopoverProps> = ({
  className,
  trigger,
  children,
  open,
  ...props
}) => {
  const { setAutoExpandLocked } = useSidebarStore();

  useEffect(() => {
    setAutoExpandLocked(open === true);
  }, [open, setAutoExpandLocked]);

  return (
    <Popover open={open} {...props}>
      <PopoverTrigger>{trigger}</PopoverTrigger>
      <PopoverContent className={className}>{children}</PopoverContent>
    </Popover>
  );
};

export default SimplePopover;
