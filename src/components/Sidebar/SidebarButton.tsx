import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { twMerge } from "tailwind-merge";

import { useSidebarStore } from "@/stores/use-sidebar-store";

import Button, { getButtonClasses } from "../Button";

interface SidebarButtonProps extends React.ComponentProps<typeof Button> {
  icon: React.ReactNode;
  label: string;
  loading?: boolean;
}

const SidebarButton = ({
  icon,
  label,
  loading,
  ...props
}: SidebarButtonProps) => {
  const { isOpen } = useSidebarStore();

  return (
    <div className="px-0.5">
      <motion.button
        className={twMerge(
          getButtonClasses({ preset: "royal" }),
          "flex items-center justify-start p-2 rounded-full h-10 transition-all duration-200 relative overflow-hidden"
        )}
        data-cy="add-audience-button"
        animate={{
          width: isOpen ? "100%" : "40px",
        }}
        transition={{
          duration: 0.05,
          ease: "easeInOut",
        }}
        onClick={props.onClick}
      >
        <motion.div
          className="flex items-center w-full absolute inset-0 h-full"
          animate={{
            left: isOpen ? "20%" : "8px",
          }}
          transition={{
            duration: 0.2,
            ease: "easeInOut",
          }}
        >
          <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
            {loading ? (
              <Loader2 className="animate-spin text-white" size={24} />
            ) : (
              icon
            )}
          </div>
          <motion.div
            className="ml-2 whitespace-nowrap overflow-hidden"
            animate={{
              opacity: isOpen ? 1 : 0,
            }}
            transition={{
              duration: 0.2,
              ease: "easeInOut",
            }}
          >
            {label}
          </motion.div>
        </motion.div>
      </motion.button>
    </div>
  );
};

export default SidebarButton;
