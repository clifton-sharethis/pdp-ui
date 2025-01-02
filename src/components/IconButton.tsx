"use client";
import { HTMLAttributes, useState } from "react";
import { usePopper } from "react-popper";
import { twMerge } from "tailwind-merge";

interface IconButtonProps extends HTMLAttributes<HTMLButtonElement> {
  className?: string;
  children: React.ReactNode;
  tooltip?: string;
  disabled?: boolean;
}

function IconButton({
  className,
  children,
  tooltip,
  disabled,
  ...props
}: IconButtonProps) {
  const [referenceElement, setReferenceElement] = useState<HTMLElement | null>(
    null
  );
  const [showTooltip, setShowTooltip] = useState(false);
  const [popperElement, setPopperElement] = useState<HTMLElement | null>(null);
  const { styles, attributes } = usePopper(referenceElement, popperElement, {
    placement: "top",
    strategy: "absolute",
  });
  const classes = getIconButtonStyles({ className, disabled });

  return (
    <button
      className={classes}
      ref={setReferenceElement}
      disabled={disabled}
      aria-label={props["aria-label"] || tooltip}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      {...props}
    >
      {children}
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
    </button>
  );
}

export function getIconButtonStyles({ className = "", disabled = false }) {
  return twMerge(
    "group transition-all border border-transparent p-1 text-royal-dark hover:bg-royal-dark-200/20 rounded-md grid place-items-center",
    disabled && "opacity-50 pointer-events-none",
    className
  );
}

export default IconButton;
