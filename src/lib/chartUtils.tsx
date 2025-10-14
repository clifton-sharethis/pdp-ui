import React from "react";
import { twMerge } from "tailwind-merge";

import IconButton from "@/components/IconButton";

export function getTextWidth(text: string, font: string): number {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return 0;
  }

  context.font = font;
  const metrics = context.measureText(text);
  return metrics.width;
}

interface LabelAction {
  icon: React.ReactNode;
  onClick: (name: string, e?: React.MouseEvent) => void;
  className?: string;
}

interface CreateLabelFormatterOptions<T> {
  width: number;
  formatLabel: (name: string) => string;
  actions?: LabelAction[];
  textClassName?: (datum: T) => string;
  onTextClick?: (name: string, datum: T) => void;
}

export function createLabelFormatter<T extends { name: string }>(
  options: CreateLabelFormatterOptions<T>
): (
  datum: T,
  renderOptions: {
    x: number;
    y: number;
    dy: string;
    fill: string;
    className: string;
  }
) => React.ReactNode {
  return function FormattedLabel(
    datum: T,
    {
      x,
      y,
      dy,
      fill,
      className,
    }: {
      x: number;
      y: number;
      dy: string;
      fill: string;
      className: string;
    }
  ) {
    const formattedLabel = options.formatLabel(datum.name);
    const hasActions = options.actions && options.actions.length > 0;

    return (
      <>
        <text
          x={x}
          y={y}
          dy={dy}
          fill={fill}
          className={
            options.textClassName
              ? twMerge(className, options.textClassName(datum))
              : className
          }
          onClick={
            options.onTextClick
              ? () => options.onTextClick?.(datum.name, datum)
              : undefined
          }
        >
          {formattedLabel}
        </text>
        {hasActions && (
          <foreignObject
            x={x + getTextWidth(formattedLabel, "12px Poppins") + 6}
            y={y - 21}
            width={options.width}
            height="40"
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              {options.actions?.map((action, index) => (
                <IconButton
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation();
                    action.onClick(datum.name, e);
                  }}
                  className={action.className || "p-0 remove-from-png"}
                  style={{ color: fill }}
                >
                  {action.icon}
                </IconButton>
              ))}
            </div>
          </foreignObject>
        )}
      </>
    );
  };
}
