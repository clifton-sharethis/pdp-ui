import React, { useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  requestFocusOnRender?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", requestFocusOnRender, ...props }, ref) => {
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
