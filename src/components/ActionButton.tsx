import { useState } from "react";
import { toast } from "sonner";

import Button, { ButtonProps } from "./Button";

interface ActionButtonProps extends Omit<ButtonProps, "onClick"> {
  onAction: () => Promise<void>;
  successMessage?: string;
  errorMessage?: string;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  onAction,
  successMessage,
  errorMessage = "Something went wrong",
  disabled,
  ...buttonProps
}) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await onAction();
      if (successMessage) {
        toast.success(successMessage);
      }
    } catch {
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      {...buttonProps}
      loading={loading}
      disabled={disabled || loading}
      onClick={handleClick}
    />
  );
};

export default ActionButton;
