import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-royal text-neutral-white",
        secondary: "border-transparent bg-mint text-neutral-white",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-neutral-100",
        gray: "border-transparent bg-neutral-500 text-neutral-200",
        draft: "border-transparent bg-neutral-500 text-neutral-200",
        approved: "bg-yellow-500 text-white rounded-md",
        submitted: "bg-blue-500 text-white rounded-md",
        processed: "bg-green-600 text-white rounded-md",
        archived:
          "border border-red-500 text-red-500 bg-transparent rounded-md",
        deleted: "bg-red-500 text-white rounded-md",
        received: "border-transparent bg-neutral-500 text-neutral-200",
        processing: "bg-yellow-500 text-white rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
