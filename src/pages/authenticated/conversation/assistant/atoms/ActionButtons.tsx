import SimpleTooltip from "@/components/SimpleTooltip";
import Button from "@/components/ui/ShadcnButton";
import {
  ActionDefinition,
  ActionNameIcons,
  ActionNameLabels,
} from "@/models/HistoryItem/Common";

interface ActionButtonsProps {
  actions: ActionDefinition[];
  onActionClick?: (action: ActionDefinition) => void;
}

const ActionButtons = ({ actions, onActionClick }: ActionButtonsProps) => {
  if (!actions || actions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {actions.map((action) => {
        const Icon = ActionNameIcons[action.name];
        return (
          <SimpleTooltip
            key={action.action_id}
            value={action.description}
            side="bottom"
            delayDuration={500}
          >
            <Button
              variant="default"
              size="sm"
              onClick={() => onActionClick?.(action)}
              className="flex items-center gap-1.5 pr-3"
            >
              <Icon size={14} />
              {ActionNameLabels[action.name]}
            </Button>
          </SimpleTooltip>
        );
      })}
    </div>
  );
};

export default ActionButtons;
