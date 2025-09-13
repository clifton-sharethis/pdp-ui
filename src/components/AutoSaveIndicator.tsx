import { Check } from "lucide-react";
import { useEffect, useState, useRef } from "react";

interface AutoSaveIndicatorProps {
  className?: string;
  trigger?: unknown;
}

const AutoSaveIndicator: React.FC<AutoSaveIndicatorProps> = ({
  className,
  trigger,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const previousTrigger = useRef<unknown>(undefined);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (!isInitialized.current) {
      previousTrigger.current = trigger;
      isInitialized.current = true;
      return;
    }

    if (previousTrigger.current !== trigger) {
      previousTrigger.current = trigger;
      setIsVisible(true);

      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [trigger]);

  return (
    <div
      className={`inline-flex items-center gap-2 text-sm transition-opacity duration-500 ${
        isVisible ? "opacity-100" : "opacity-0"
      } ${className || ""}`}
    >
      <div className="rounded-full bg-green-500 h-7 w-7 flex items-center justify-center">
        <Check size={18} className="text-white" />
      </div>
      <span className="text-neutral-100 mr-2">This audience is auto-saved</span>
    </div>
  );
};

export default AutoSaveIndicator;
