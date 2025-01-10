import { Pencil } from "lucide-react";
import { ComponentProps, useCallback, useRef } from "react";
import { twMerge } from "tailwind-merge";

import IconButton from "./IconButton";
import useOnClickOutside from "../hooks/useOnClickOutside";

export interface InputContainerProps extends ComponentProps<"div"> {
  className?: string;
  editButtonClassName?: string;
  children?: React.ReactNode;
  editable?: boolean;
  editing?: boolean;
  unstyled?: boolean;
  onEditClick?: () => void;
  onEditDismiss?: () => void;
}

const InputContainer: React.FC<InputContainerProps> = ({
  className,
  editButtonClassName,
  children,
  editable,
  editing,
  unstyled,
  onEditClick = () => {},
  onEditDismiss = () => {},
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleClickOutside = useCallback(() => {
    if (editing) {
      onEditDismiss?.();
    }
  }, [editing, onEditDismiss]);
  useOnClickOutside(containerRef, handleClickOutside);

  return (
    <div
      ref={containerRef}
      className={twMerge(
        "relative",
        !unstyled &&
          "relative border-[2px] border-neutral-400 rounded-xl bg-neutral-600 text-neutral-100 px-4 py-3 w-fit",
        className
      )}
    >
      {children}
      {editable && !editing && (
        <IconButton
          onClick={onEditClick}
          className={twMerge("absolute right-2", editButtonClassName)}
        >
          <Pencil size={20} className="text-neutral-300" />
        </IconButton>
      )}
    </div>
  );
};

export default InputContainer;
