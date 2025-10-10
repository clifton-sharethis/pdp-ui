import React from "react";

import Modal from "@/components/Modal";
import PopoverMenuInputItem from "@/components/PopoverMenuInputItem"; // import your input item
import SimplePopover, { SimplePopoverProps } from "@/components/SimplePopover";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";

export interface PopoverCustomFieldSearchMenuPanelProps
  extends Omit<SimplePopoverProps, "children"> {
  className?: string;
  options: PopoverMenuPanelOption[];
  emptyMessage?: string;
}

interface PopoverMenuPanelOption {
  label: string;
  value?: string;
  onchange?: (inputValue: string) => void;
}

const PopoverCustomFieldSearchMenuPanel: React.FC<PopoverCustomFieldSearchMenuPanelProps> = ({
  className,
  options,
  emptyMessage = "No options found",
  ...popoverProps
}) => {
  const { isMobile } = useSidebarStore();

  const contentRender = (
    <div className={cn("flex flex-col gap-0", className)}>
      <div className={"flex flex-col gap-0 flex-1 min-h-0"}>
        <div className="flex-1 overflow-auto px-1 py-2 space-y-1">
          {options.length ? (
            options.map((option, index) => (
              <PopoverMenuInputItem
                key={index}
                value={option.value || ""}
                label={option.label}
                onChange={(inputVal) => option.onchange?.(inputVal)}
              />
            ))
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-gray-500 h-full">
              {emptyMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Modal className={cn("rounded-none p-0", className)} contentClassName="p-0" {...popoverProps}>
        {contentRender}
      </Modal>
    );
  }

  return (
    <SimplePopover className={cn("rounded-full p-0", className)} {...popoverProps}>
      {contentRender}
    </SimplePopover>
  );
};

export default PopoverCustomFieldSearchMenuPanel;
