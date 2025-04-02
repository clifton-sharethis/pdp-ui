import { useEffect, useRef, useState } from "react";

export interface SimpleTabOption<T extends string = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export function SimpleTabs<T extends string = string>({
  options,
  active,
  hidden = [],
  onClick,
}: {
  options: SimpleTabOption<T>[];
  active: T;
  hidden?: T[] | T;
  onClick: (newTab: T) => void;
}) {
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
    <div ref={containerRef} className="flex flex-0 gap-4 relative pb-1 mb-2">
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
            disabled={option.disabled}
            key={option.value}
            className={`flex items-center gap-2 py-2 text-p transition-all sb ${
              option.value === active ? "text-royal" : ""
            } ${option.disabled ? "text-gray-400 cursor-not-allowed" : ""}`}
            onClick={() => onClick(option.value)}
          >
            <span className="flex items-center gap-2 transition-all">
              {option.label}
            </span>
          </button>
        ))}
    </div>
  );
}
