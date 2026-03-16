import React from "react";

import MenuPanel, { MenuPanelProps } from "@/components/MenuPanel";
import Modal from "@/components/Modal";
import SimplePopover, { SimplePopoverProps } from "@/components/SimplePopover";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";

export { PopoverMenuItem } from "@/components/MenuPanel";

export interface PopoverMenuPanelProps
  extends Omit<SimplePopoverProps, "children">,
    Omit<MenuPanelProps, "className"> {
  className?: string;
}

/**
 * Renders a popover menu panel with search functionality and a list of selectable options.
 *
 * @component
 * @param {Object} props - The component properties
 * @param {string} [props.className] - Additional CSS classes for the popover menu panel
 * @param {string} [props.renderAreaClassName] - CSS classes for the render area
 * @param {PopoverMenuPanelOption[]} props.options - List of selectable options
 * @param {string} [props.value] - Currently selected option value
 * @param {string} [props.search] - Current search input value
 * @param {string} [props.searchPlaceholder] - Placeholder text for the search input
 * @param {boolean} [props.submitDisabled] - Whether the submit button is disabled
 * @param {React.ReactNode} [props.searchAppendRender] - Additional content to render after search input
 * @param {(search: string) => void} [props.onSearchChange] - Callback for search input changes
 * @param {(value: string) => void} [props.onChange] - Callback when an option is selected
 * @param {(value: string) => void} [props.onClear] - Callback when an option is cleared
 * @param {() => void} [props.onSubmit] - Optional submit handler
 * @param {() => void} [props.onCancel] - Optional cancel handler
 * @returns {React.ReactElement} A popover menu panel component
 */ const PopoverMenuPanel: React.FC<PopoverMenuPanelProps> = ({
  className,
  renderAreaClassName,
  options,
  value,
  search,
  searchPlaceholder,
  submitDisabled,
  emptyMessage,
  onSearchChange,
  onChange,
  onClear,
  onSubmit,
  onCancel,
  ...popoverProps
}) => {
  // MARK: stores
  const { isMobile } = useSidebarStore();

  // MARK: render
  const menuPanelProps: MenuPanelProps = {
    className,
    renderAreaClassName,
    options,
    value,
    search,
    searchPlaceholder,
    submitDisabled,
    emptyMessage,
    onSearchChange,
    onChange,
    onClear,
    onSubmit,
    onCancel,
  };

  if (isMobile) {
    return (
      <Modal
        className={cn("rounded-none p-0", className)}
        contentClassName="p-0"
        {...popoverProps}
      >
        <MenuPanel {...menuPanelProps} />
      </Modal>
    );
  }

  return (
    <SimplePopover
      className={cn("rounded-full p-0", className)}
      {...popoverProps}
    >
      <MenuPanel {...menuPanelProps} />
    </SimplePopover>
  );
};

export default PopoverMenuPanel;
