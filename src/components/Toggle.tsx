import { InputHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

type ToggleProps = {
  label?: string;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>;

const Toggle = ({ label, className, ...props }: ToggleProps) => {
  return (
    <label
      className={twMerge("inline-flex items-center cursor-pointer", className)}
    >
      <input type="checkbox" className="sr-only peer" {...props} />
      <div
        className={`
        relative
        w-9
        h-5
        bg-gray-300
        rounded-full
        peer
        peer-checked:after:translate-x-4
        peer-checked:after:border-royal
        after:content-['']
        after:absolute
        after:top-[2px]
        after:start-[2px]
        after:bg-white
        after:border-gray-300
        after:border
        after:rounded-full
        after:h-4
        after:w-4
        after:transition-all
        peer-checked:bg-royal
        transition-all
        `}
      ></div>
      {label && (
        <span className="whitespace-nowrap ms-3 text-sm font-medium text-gray-900 dark:text-gray-300">
          Toggle me
        </span>
      )}
    </label>
  );
};

export default Toggle;
