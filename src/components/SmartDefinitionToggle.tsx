import { SparklesIcon } from "lucide-react";
import React from "react";

import Card from "./Card";
import Toggle from "./Toggle";

interface SmartDefinitionToggleProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}

const SmartDefinitionToggle: React.FC<SmartDefinitionToggleProps> = ({
  checked,
  onCheckedChange,
  disabled = false,
}) => {
  return (
    <Card
      className="py-2 border-transparent"
      contentClassName="px-0 flex flex-row gap-3"
    >
      <SparklesIcon className={disabled ? "text-gray-400" : "text-royal"} />
      <Toggle
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
        disabled={disabled}
      />
    </Card>
  );
};

export default SmartDefinitionToggle;
