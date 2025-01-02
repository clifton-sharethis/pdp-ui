"use client";

import React, { ComponentProps, forwardRef } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { twMerge } from "tailwind-merge";

type InputAndTextarea = ComponentProps<"textarea">;

interface DynamicInput extends InputAndTextarea {
  maxRows?: number;
}

const DynamicInput: React.ForwardRefRenderFunction<
  HTMLInputElement | HTMLTextAreaElement,
  DynamicInput
> = ({ className, children, ...props }, ref) => {
  return (
    <TextareaAutosize
      //@ts-ignore
      ref={ref}
      className={twMerge(
        "outline-none block w-full custom-scrollbar resize-none py-4",
        props.disabled && "grayscale opacity-50",
        className
      )}
      spellCheck={false}
      {...props}
    ></TextareaAutosize>
  );
};

export default forwardRef(DynamicInput);
