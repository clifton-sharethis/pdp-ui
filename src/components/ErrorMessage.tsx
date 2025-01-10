import { PropsWithChildren } from "react";

import { cn } from "../lib/utils";

const ErrorMessage = ({
  className,
  ...props
}: PropsWithChildren<{
  className?: string;
}>) => {
  return (
    <p
      className={cn(
        "text-sm font-medium px-2 rounded-md inline-block bg-red-600 text-white self-start justify-self-start",
        className
      )}
      {...props}
    >
      {props.children}
    </p>
  );
};

export default ErrorMessage;
