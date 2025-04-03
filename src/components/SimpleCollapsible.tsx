import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/Collapsible";

interface SimpleCollapsibleProps {
  icon?: React.ReactNode;
  label?: string;
  isOpen?: boolean;
  children?: React.ReactNode;
  open?: boolean;
  renderTrigger?: (
    isOpen: boolean,
    props: {
      icon?: React.ReactNode;
      label?: string;
      chevron: React.ReactNode;
    }
  ) => React.ReactNode;
  onOpenChange?: (open: boolean) => void;
}

const SimpleCollapsible = ({
  icon,
  label,
  isOpen = true,
  children,
  open,
  renderTrigger = (isOpen, { icon, label, chevron }) => {
    if (!isOpen) return null;
    return label ? (
      <div className="flex items-center w-full">
        <span className="flex-1 truncate">{label}</span>
        {icon ? chevron : null}
      </div>
    ) : (
      chevron
    );
  },
  onOpenChange,
}: SimpleCollapsibleProps) => {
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
        {renderTrigger(isOpen, { icon, label, chevron })}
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

export default SimpleCollapsible;
