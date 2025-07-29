import { SparklesIcon } from "lucide-react";
import React from "react";

import Card from "./Card";
import Toggle from "./Toggle";

interface SmartDefinitionToggleProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

const SmartDefinitionToggle: React.FC<SmartDefinitionToggleProps> = ({
  checked,
  onCheckedChange,
}) => {
  return (
    <Card
      className="py-2 border-neutral-400"
      contentClassName="px-3 flex flex-row gap-3"
    >
      <SparklesIcon className="text-royal" />
      <Toggle
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
      />
    </Card>
  );
};

export default SmartDefinitionToggle;
