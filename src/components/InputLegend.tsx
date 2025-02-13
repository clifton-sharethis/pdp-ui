import classNames from "classnames";
import { ReactNode } from "react";

interface FormControlProps {
  legendClassname?: string;
  fieldsetClassName?: string;
  className?: string;
  children: ReactNode;
  label: string;
}

const InputLegend: React.FC<FormControlProps> = ({
  fieldsetClassName,
  legendClassname,
  className,
  children,
  label,
}) => {
  return (
    <div className={classNames("relative", className)}>
      <fieldset
        className={classNames(
          "border border-neutral-300 rounded-md relative bg-neutral-white overflow-hidden px-4 pt-2 pb-3",
          fieldsetClassName
        )}
      >
        <legend className={classNames("text-xs pt-0", legendClassname)}>
          {label}
        </legend>
        {children}
      </fieldset>
    </div>
  );
};

export default InputLegend;
