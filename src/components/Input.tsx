import React, { useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  requestFocusOnRender?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", requestFocusOnRender, leftIcon, ...props }, ref) => {
    const localRef = useRef<HTMLInputElement>(null);
    const currentRef = ref || localRef;

    useEffect(() => {
      if (
        requestFocusOnRender &&
        typeof currentRef === "object" &&
        currentRef.current
      ) {
        currentRef.current.focus();
      }
    }, [requestFocusOnRender, currentRef]);

    if (leftIcon) {
      return (
        <div className="relative">
          <input
            type={type}
            className={twMerge("input pl-10", className)}
            ref={currentRef}
            {...props}
          />
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
            {leftIcon}
          </div>
        </div>
      );
    }

    return (
      <input
        type={type}
        className={twMerge("input", className)}
        ref={currentRef}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

export { Input };
