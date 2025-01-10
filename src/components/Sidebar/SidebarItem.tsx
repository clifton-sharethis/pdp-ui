import { motion, AnimatePresence } from "framer-motion";
import { forwardRef } from "react";
import { useLocation, NavLink } from "react-router";
import { twMerge } from "tailwind-merge";

import { cn } from "../../lib/utils";
import { useSidebarStore } from "../../stores/use-sidebar-store";

interface SidebarItemProps {
  className?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  label?: string;
  href?: string;
  selected?: boolean;
  onClick?: () => void;
}

const SidebarItem = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  SidebarItemProps
>(({ children, className, icon, label, href, selected, onClick }, ref) => {
  const location = useLocation();
  const { isOpen } = useSidebarStore();
  selected = selected || location.pathname.startsWith(href || "nomatch");

  const content = (
    <div className="flex items-center w-full">
      {icon && (
        <span
          className={twMerge(
            "flex-shrink-0 w-6 h-6 flex items-center justify-center transition-[margin] duration-200 ease-linear",
            isOpen ? "mr-2" : "mx-0.5"
          )}
        >
          {icon}
        </span>
      )}
      <AnimatePresence initial={false}>
        {(children || (isOpen && label)) && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15, ease: "easeInOut" }}
            className={cn("flex-1 font-semibold truncate", className)}
          >
            {children || label}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const classes = twMerge(
    "text-sm flex items-center p-2 rounded-md w-full h-10 min-h-[2.5rem]",
    "text-left justify-start",
    "hover:bg-neutral-500 hover:text-neutral-100",
    "overflow-hidden whitespace-nowrap outline-none ring-royal-100 focus-visible:ring-2",
    "data-[state=closed]:justify-center",
    selected && "bg-neutral-500 font-medium text-neutral-100",
    className
  );

  if (!href) {
    return (
      <button
        className={classes}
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
      to={href}
      onClick={onClick}
      className={classes}
      ref={ref as React.LegacyRef<HTMLAnchorElement>}
      data-state={isOpen ? "open" : "closed"}
    >
      {content}
    </NavLink>
  );
});

SidebarItem.displayName = "SidebarItem";

export type { SidebarItemProps };
export default SidebarItem;
