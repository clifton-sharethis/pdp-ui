import { ComponentProps, useState } from "react";
import { twMerge } from "tailwind-merge";

import { usePopper } from "react-popper";
import { Loader2 } from "lucide-react";

export type ButtonPreset =
  | "purple"
  | "pink"
  | "blue"
  | "green"
  | "ghost"
  | "error"
  | "yellow"
  | "royal"
  | "gray";

interface ButtonProps extends ComponentProps<"button"> {
  selected?: boolean;
  preset?: ButtonPreset;
  loading?: boolean;
  href?: string;
  tooltip?: string;
  noHoverForDisabled?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  className,
  children,
  preset = "royal",
  selected,
  loading,
  disabled,
  tooltip,
  noHoverForDisabled,
  ...props
}) => {
  const [referenceElement, setReferenceElement] = useState<HTMLElement | null>(
    null
  );
  const [showTooltip, setShowTooltip] = useState(false);
  const [popperElement, setPopperElement] = useState<HTMLElement | null>(null);
  const { styles, attributes } = usePopper(referenceElement, popperElement, {
    placement: "top",
    strategy: "absolute",
  });

  const containerClasses = getButtonClasses({
    disabled,
    selected,
    preset,
    className: twMerge(className),
    noHoverForDisabled,
  });

  return (
    <button
      className={containerClasses}
      disabled={disabled || loading}
      ref={setReferenceElement}
      aria-label={props["aria-label"] || tooltip}
      onPointerEnter={() => setShowTooltip(true)}
      onPointerLeave={() => setShowTooltip(false)}
      {...props}
    >
      <div className="relative flex items-center justify-center">
        <div className={loading ? "opacity-0" : "opacity-100"}>{children}</div>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-inherit">
            <Loader2 className="animate-spin" />
          </div>
        )}
      </div>
      <span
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
      </span>
    </button>
  );
};

export function getButtonClasses({
  disabled,
  selected,
  preset,
  className,
  noHoverForDisabled,
}: Partial<ButtonProps>): string {
  return twMerge(
    "flex items-center justify-center min-h-[32px]",
    "rounded-full px-3 py-1 font-semibold text-p text-sm transition-all",
    preset === "green" &&
      twMerge(
        "bg-mint text-neutral-white",
        !noHoverForDisabled && "hover:bg-mint-50"
      ),
    preset === "royal" &&
      twMerge(
        "bg-royal text-neutral-white",
        !noHoverForDisabled && "hover:bg-royal-50"
      ),
    preset === "error" &&
      twMerge(
        "bg-error text-neutral-white",
        !noHoverForDisabled && "hover:bg-error-50"
      ),
    preset === "blue" &&
      twMerge(
        "bg-blue-100 text-neutral-white",
        !noHoverForDisabled && "hover:bg-blue-50"
      ),
    preset === "pink" &&
      twMerge(
        "bg-pink-100 text-neutral-white",
        !noHoverForDisabled && "hover:bg-pink-50"
      ),
    preset === "purple" &&
      twMerge(
        "bg-purple-100 text-neutral-white",
        !noHoverForDisabled && "hover:bg-purple-50"
      ),
    preset === "yellow" &&
      twMerge(
        "bg-yellow-100 text-neutral-white",
        !noHoverForDisabled && "hover:bg-yellow-50"
      ),
    preset === "ghost" &&
      twMerge("bg-transparent", !noHoverForDisabled && "hover:underline"),
    preset === "gray" &&
      twMerge("bg-transparent", !noHoverForDisabled && "hover:bg-gray-100"),
    disabled && !selected && "grayscale opacity-50",
    className
  );
}

export default Button;
