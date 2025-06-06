import React from "react";

export interface TriggerProps {
  children: React.ReactNode;
  onTrigger?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

const Trigger: React.FC<TriggerProps> = ({ children, onTrigger }) => {
  function handleTrigger(e: React.MouseEvent<HTMLDivElement>) {
    e.stopPropagation();
    onTrigger?.(e);
  }

  return (
    <div className="cursor-pointer" onClick={handleTrigger}>
      {children}
    </div>
  );
};

export default Trigger;
