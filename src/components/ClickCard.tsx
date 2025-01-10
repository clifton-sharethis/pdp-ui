import * as PopoverPrimitive from "@radix-ui/react-popover";
import { motion } from "framer-motion";
import * as React from "react";

import { cn } from "../lib/utils";

const ClickCard = PopoverPrimitive.Root;

const ClickCardTrigger = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <PopoverPrimitive.Trigger
    ref={ref}
    className={cn("", className)}
    {...props}
  />
));

ClickCardTrigger.displayName = PopoverPrimitive.Trigger.displayName;

interface ClickCardContentProps
  extends React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> {
  ghostOffset?: number;
}

const ClickCardContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  ClickCardContentProps
>(
  (
    {
      className,
      align = "center",
      sideOffset = 4,
      ghostOffset = 0,
      style,
      ...props
    },
    ref
  ) => (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        style={{
          ...style,
          padding: ghostOffset,
          margin: -ghostOffset,
        }}
        className={cn("z-50 min-w-[8rem] overflow-visible", className)}
        {...props}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        >
          <div className="overflow-hidden rounded-md border bg-white p-1 shadow-md">
            {props.children}
          </div>
        </motion.div>
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  )
);

ClickCardContent.displayName = PopoverPrimitive.Content.displayName;

const ClickCardItem = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      inset && "pl-8",
      className
    )}
    {...props}
  />
));

ClickCardItem.displayName = "ClickCardItem";

export { ClickCard, ClickCardTrigger, ClickCardContent, ClickCardItem };
