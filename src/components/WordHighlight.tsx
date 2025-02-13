import classNames from "classnames";
import { ComponentProps } from "react";

interface WordHighlightProps extends ComponentProps<"span"> {
  type?: "royal" | "yellow";
}

const WordHighlight: React.FC<WordHighlightProps> = ({
  className,
  children,
  type = "royal",
}) => {
  return (
    <div className={classNames("relative z-0 w-fit", className)}>
      <div
        className={classNames(
          "absolute bottom-0 left-0 w-full h-1/2  rounded-3xl -z-10",
          {
            "bg-royal-light-200": type === "royal",
            "bg-yellow-200": type === "yellow",
          }
        )}
      />
      {children}
    </div>
  );
};

export default WordHighlight;
