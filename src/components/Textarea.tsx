import React, { useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  requestFocusOnRender?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, requestFocusOnRender, ...props }, ref) => {
    const localRef = useRef<HTMLTextAreaElement>(null);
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
      <textarea
        className={twMerge("input", "h-auto", className)}
        ref={currentRef}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
