import { SparklesIcon } from "lucide-react";
import React from "react";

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
    <div className="flex flex-row gap-3 border-transparent">
      <SparklesIcon className={disabled ? "text-gray-400" : "text-royal"} />
      <Toggle
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
        disabled={disabled}
      />
    </div>
  );
};

export default SmartDefinitionToggle;
