import { Info } from "lucide-react";
import React from "react";

import { cn } from "@/lib/utils";

interface CenteredInfoMessageProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  children: React.ReactNode;
}

/**
 * A centered informational message component that displays an info icon and children content.
 *
 * @param {CenteredInfoMessageProps} props - The component props
 * @param {string} [props.className] - Optional additional CSS classes to apply to the container
 * @param {React.ReactNode} props.children - The content to be displayed below the info icon
 * @returns {React.ReactElement} A centered div with an info icon and child content
 */
const CenteredInfoMessage: React.FC<CenteredInfoMessageProps> = React.memo(
  ({ className, children, ...props }) => {
    if (!children) {
      console.warn("CenteredInfoMessage: children prop is required");
      return null;
    }

    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 text-gray-500 w-full h-full p-4 sm:p-8",
          className
        )}
        {...props}
      >
        <Info size={30} />
        {children}
      </div>
    );
  }
);

export default CenteredInfoMessage;
