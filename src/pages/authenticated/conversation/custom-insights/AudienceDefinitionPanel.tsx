import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";

import SimpleTooltip from "@/components/SimpleTooltip";
import Button from "@/components/ui/ShadcnButton";
import { Conversation } from "@/models/Conversation";
import AudienceDefinition from "@/pages/authenticated/conversation/layout/AudienceDefinition";

interface AudienceDefinitionToggleButtonProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function AudienceDefinitionToggleButton({
  isOpen,
  onToggle,
}: AudienceDefinitionToggleButtonProps) {
  return (
    <SimpleTooltip
      value={isOpen ? "Hide Audience Definition" : "Show Audience Definition"}
      side="bottom"
    >
      <Button variant="ghost" size="icon" onClick={onToggle}>
        <SlidersHorizontal size={24} />
      </Button>
    </SimpleTooltip>
  );
}

interface AudienceDefinitionSidePanelProps {
  conversation: Conversation;
  onUpdateAudience: () => void;
  isOpen: boolean;
}

export function AudienceDefinitionSidePanel({
  conversation,
  onUpdateAudience,
  isOpen,
}: AudienceDefinitionSidePanelProps) {
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{
            width: "auto",
            opacity: 1,
            transition: {
              width: { duration: 0.3, ease: "easeOut" },
              opacity: { duration: 0.2, ease: "easeInOut", delay: 0.1 },
            },
          }}
          exit={{
            width: 0,
            opacity: 0,
            transition: {
              width: { duration: 0.3, ease: "easeIn" },
              opacity: { duration: 0.1, ease: "easeInOut" },
            },
          }}
          className="h-full overflow-hidden flex-shrink-0"
        >
          <div className="w-[23rem] lg:w-[36rem] h-full">
            <AudienceDefinition
              conversation={conversation}
              onUpdateAudience={onUpdateAudience}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
