import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export interface SimpleTabsProps<T extends string = string> {
  className?: string;
  options: SimpleTabOption<T>[];
  active: T;
  hidden?: T[] | T;
  onClick: (newTab: T) => void;
}

export interface SimpleTabOption<T extends string = string> {
  label: string;
  value: T;
  disabled?: boolean;
  title?: string;
  notify?: boolean;
}

/**
 * Renders a set of tabs with an animated active bar indicator.
 *
 * @template T - The type of tab values, defaulting to string
 * @param {Object} props - The component props
 * @param {string} [props.className] - Additional CSS classes for styling the tabs container
 * @param {SimpleTabOption<T>[]} props.options - Array of tab options to render
 * @param {T} props.active - The currently active tab value
 * @param {T[] | T} [props.hidden=[]] - Tab values to hide from rendering
 * @param {(newTab: T) => void} props.onClick - Callback function triggered when a tab is clicked
 * @returns {React.ReactElement} A tabs component with an animated active bar
 */
export function SimpleTabs<T extends string = string>({
  className,
  options,
  active,
  hidden = [],
  onClick,
}: SimpleTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeBarPosition, setActiveBarPosition] = useState(0);
  const [activeBarLength, setActiveBarLength] = useState(0);

  useEffect(() => {
    const activeButton = containerRef.current?.querySelector(
      `#${active}`
    ) as HTMLElement;
    if (activeButton) {
      setActiveBarPosition(activeButton.offsetLeft);
      setActiveBarLength(activeButton.offsetWidth / 1.2);
    }
  }, [active]);

  return (
    <div
      ref={containerRef}
      className={cn("flex flex-0 gap-4 relative pb-1 mb-2", className)}
    >
      <div
        className="absolute bottom-0 left-0 h-1 bg-royal rounded-full transition-all duration-300"
        style={{
          transform: `translateX(${activeBarPosition}px)`,
          width: `${activeBarLength}px`,
        }}
      />
      {options
        .filter((option) => ![hidden].flat().includes(option.value))
        .map((option) => (
          <button
            id={option.value}
            key={option.value}
            title={option.title}
            aria-disabled={option.disabled}
            className={`flex items-center gap-2 py-2 text-p transition-all sb ${
              option.value === active ? "text-royal" : ""
            } ${option.disabled ? "text-gray-400 cursor-not-allowed" : ""}`}
            onClick={() =>
              option.disabled ? undefined : onClick(option.value)
            }
          >
            <span className="relative flex items-center gap-2 transition-all">
              {option.label}
              {option.notify && (
                <span
                  className="absolute -top-1 -right-2 h-2 w-2 rounded-full bg-purple-700"
                  aria-hidden
                />
              )}
            </span>
          </button>
        ))}
    </div>
  );
}
