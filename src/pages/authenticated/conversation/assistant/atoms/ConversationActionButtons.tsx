import { HelpCircle } from "lucide-react";

import SimpleTooltip from "@/components/SimpleTooltip";
import Button from "@/components/ui/ShadcnButton";
import {
  ActionDefinition,
  ActionNameIcons,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";

interface ConversationActionButtonsProps {
  actions: ActionDefinition[];
  onActionClick?: (action: ActionDefinition) => void;
  loading?: boolean;
}

const ConversationActionButtons = ({
  actions,
  onActionClick,
  loading = false,
}: ConversationActionButtonsProps) => {
  if (!actions || actions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {actions.map((action) => {
        const Icon = ActionNameIcons[action.name] || HelpCircle;
        const label = ActionNameLabels[action.name] || "Unknown Action";

        return (
          <SimpleTooltip
            key={action.actionId}
            value={action.description}
            side="bottom"
            delayDuration={500}
          >
            <Button
              variant="default"
              size="sm"
              onClick={() => onActionClick?.(action)}
              disabled={loading}
              className="flex items-center gap-1.5 pr-3"
            >
              <Icon size={14} />
              {label}
            </Button>
          </SimpleTooltip>
        );
      })}
    </div>
  );
};

export default ConversationActionButtons;
