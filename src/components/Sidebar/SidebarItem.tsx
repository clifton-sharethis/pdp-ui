import { motion, AnimatePresence } from "framer-motion";
import { forwardRef, useMemo } from "react";
import { NavLink } from "react-router";
import { twMerge } from "tailwind-merge";

import SimpleTooltip from "@/components/SimpleTooltip";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/stores/use-sidebar-store";

interface SidebarItemProps {
  variant?: "root" | "subgroup" | "subitem";
  className?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  label?: string;
  href?: string;
  disabled?: boolean;
  exact?: boolean;
  showTooltip?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
}

const SidebarItem = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  SidebarItemProps
>(
  (
    {
      variant = "root",
      children,
      className,
      icon,
      label,
      href,
      disabled,
      exact = true,
      showTooltip = false,
      onClick,
    },
    ref
  ) => {
    const { isOpen } = useSidebarStore();

    const isClickable = useMemo(
      () => href !== undefined || onClick !== undefined,
      [href, onClick]
    );

    const contentDiv = (
      <div
        className={cn(
          "flex items-center w-full gap-2",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        {icon && (
          <div
            className={twMerge(
              "flex-shrink-0 w-6 h-6 flex items-center justify-center transition-[margin] duration-200 ease-linear",
              variant === "subitem" && "absolute -left-3 bg-neutral-white"
            )}
          >
            {icon}
          </div>
        )}
        <AnimatePresence initial={false}>
          {(children || (isOpen && label)) && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15, ease: "easeInOut" }}
              className={cn(
                "flex-1 truncate",
                variant === "root"
                  ? "font-semibold"
                  : variant === "subgroup"
                    ? "font-medium"
                    : "font-normal"
              )}
            >
              {children || label}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );

    const content = showTooltip ? (
      <SimpleTooltip
        value={String(children || label || "")}
        side="right"
        delayDuration={800}
        asChild
      >
        {contentDiv}
      </SimpleTooltip>
    ) : (
      contentDiv
    );

    const getClasses = (selected: boolean) =>
      twMerge(
        "text-sm flex items-center px-2 py-1.5 rounded-md w-full",
        "text-left justify-start",
        "overflow-hidden whitespace-nowrap outline-none",
        "data-[state=closed]:justify-center",
        !isClickable && "cursor-auto",
        isClickable && "hover:bg-neutral-500 hover:text-neutral-100",
        isClickable && "ring-royal-100 focus-visible:ring-2",
        selected && "bg-neutral-500 font-medium text-neutral-100",
        variant === "subitem" && "ml-0.5 w-[calc(100%-0.25rem)]",
        className
      );

    if (!href) {
      return (
        <button
          className={getClasses(false)}
          onClick={onClick}
          ref={ref as React.LegacyRef<HTMLButtonElement>}
          data-state={isOpen ? "open" : "closed"}
          type="button"
        >
          {content}
        </button>
      );
    }

    return (
      <NavLink
        end={exact}
        to={href}
        onClick={onClick}
        className={({ isActive }) => getClasses(isActive)}
        ref={ref as React.LegacyRef<HTMLAnchorElement>}
        data-state={isOpen ? "open" : "closed"}
      >
        {content}
      </NavLink>
    );
  }
);

SidebarItem.displayName = "SidebarItem";

export type { SidebarItemProps };
export default SidebarItem;
