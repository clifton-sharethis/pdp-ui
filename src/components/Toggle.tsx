import { InputHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

type ToggleProps = {
  label?: string;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>;

const Toggle = ({ label, className, ...props }: ToggleProps) => {
  return (
    <label
      className={twMerge(
        "inline-flex items-center",
        props.disabled ? "cursor-not-allowed" : "cursor-pointer",
        className
      )}
    >
      <input type="checkbox" className="sr-only peer" {...props} />
      <div
        className={twMerge(
          `
          relative
          w-9
          h-5
          bg-gray-300
          rounded-full
          peer
          peer-checked:after:translate-x-4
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
          transition-all
          `,
          props.disabled
            ? "opacity-50 peer-checked:bg-gray-400 peer-checked:after:border-gray-400"
            : "peer-checked:bg-royal peer-checked:after:border-royal"
        )}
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
