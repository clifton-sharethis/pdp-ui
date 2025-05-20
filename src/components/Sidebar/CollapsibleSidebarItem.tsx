import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../Collapsible";
import SidebarItem, { SidebarItemProps } from "./SidebarItem";

interface CollapsibleSidebarItemProps {
  icon?: React.ReactNode;
  label: string;
  isOpen?: boolean;
  children?: React.ReactNode;
  href?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClick?: SidebarItemProps["onClick"];
}

const CollapsibleSidebarItem = ({
  icon,
  label,
  isOpen = true,
  children,
  href,
  open,
  onOpenChange,
  onClick,
}: CollapsibleSidebarItemProps) => {
  const chevron = (
    <motion.span
      className="flex-shrink-0"
      initial={{ rotate: open ? 180 : 0 }}
      animate={{ rotate: open ? 180 : 0 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
    >
      <ChevronDown size={20} />
    </motion.span>
  );
  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <SidebarItem
          className="mb-0.5"
          href={href}
          onClick={onClick}
          icon={!icon ? chevron : icon}
        >
          {isOpen && (
            <div className="flex items-center w-full">
              <span className="flex-1 truncate">{label}</span>
              {icon ? chevron : null}
            </div>
          )}
        </SidebarItem>
      </CollapsibleTrigger>
      <AnimatePresence initial={false}>
        {isOpen && open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{
              height: "auto",
              opacity: 1,
              transition: {
                height: { duration: 0.2, ease: "easeOut" },
                opacity: { duration: 0.2, ease: "easeInOut" },
              },
            }}
            exit={{
              height: 0,
              opacity: 0,
              transition: {
                height: { duration: 0.2, ease: "easeIn" },
                opacity: { duration: 0.1, ease: "easeInOut" },
              },
            }}
            style={{ overflow: "hidden" }}
          >
            <CollapsibleContent forceMount>{children}</CollapsibleContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Collapsible>
  );
};

export default CollapsibleSidebarItem;
