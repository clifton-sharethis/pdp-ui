import { Info } from "lucide-react";
import { useState } from "react";
import { usePopper } from "react-popper";
import { twMerge } from "tailwind-merge";

const InfoTooltip = ({
  className,
  tooltip,
  size = "md",
}: {
  className?: string;
  tooltip: string;
  size?: "md" | "sm";
}) => {
  const [referenceElement, setReferenceElement] = useState<HTMLElement | null>(
    null
  );
  const [showTooltip, setShowTooltip] = useState(false);
  const [popperElement, setPopperElement] = useState<HTMLElement | null>(null);
  const { styles, attributes } = usePopper(referenceElement, popperElement, {
    placement: "auto",
    strategy: "absolute",
  });

  return (
    <span
      ref={setReferenceElement}
      className="relative"
      aria-label={tooltip}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <Info size={size === "md" ? 16 : 14} className={className} />
      <div
        ref={setPopperElement}
        style={{ ...styles.popper, zIndex: 50 }}
        {...attributes.popper}
        className={twMerge(
          "bg-gray-700 whitespace-nowrap text-white text-xs rounded py-1 px-2 shadow-md transition-opacity duration-300",
          showTooltip && tooltip
            ? "opacity-100"
            : "opacity-0 pointer-events-none"
        )}
      >
        {tooltip}
      </div>
    </span>
  );
};

export default InfoTooltip;
