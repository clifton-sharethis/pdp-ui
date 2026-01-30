import { useEffect, useRef, useState } from "react";

interface UseButtonTooltipOptions {
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Custom hook to manage tooltip open/close state for button triggers with protection
 * against unwanted reopening after button clicks or when the button becomes enabled again.
 *
 * @param options - Configuration options
 * @param options.disabled - Whether the button is disabled
 * @param options.loading - Whether the button is in a loading state
 * @returns Button tooltip control interface
 */
export function useButtonTooltip({
  disabled = false,
  loading = false,
}: UseButtonTooltipOptions = {}) {
  const [open, setOpen] = useState(false);
  const justClickedRef = useRef(false);

  const handleButtonClick = () => {
    setOpen(false);
    justClickedRef.current = true;
  };

  const handleOpenChange = (newOpen: boolean) => {
    // Don't allow opening if button is disabled or we just clicked
    if (disabled || loading || justClickedRef.current) {
      setOpen(false);
    } else {
      setOpen(newOpen);
    }
  };

  // Reset the justClicked flag when button becomes enabled again
  useEffect(() => {
    if (!disabled && !loading) {
      const timer = setTimeout(() => {
        justClickedRef.current = false;
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [disabled, loading]);

  return {
    open,
    onOpenChange: handleOpenChange,
    onButtonClick: handleButtonClick,
  };
}
