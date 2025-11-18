import * as React from "react";

import SimplePopover, { SimplePopoverProps } from "@/components/SimplePopover";

const StyledPopover: React.FC<SimplePopoverProps> = ({
  children,
  className,
  ...props
}) => {
  return (
    <SimplePopover className={className} {...props}>
      <div className="relative overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="absolute inset-0 h-3 bg-royal-100 rounded-t-lg" />

        <div className="relative z-10 mt-1.5 py-3 px-4 text-xs align-middle rounded-lg bg-white">
          {children}
        </div>
      </div>
    </SimplePopover>
  );
};

StyledPopover.displayName = "StyledPopover";

export default StyledPopover;
