import { useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";

export const FieldContainer: React.FC<
  {
    children: React.ReactNode;
    label: string;
    highlight?: boolean;
  } & React.HTMLAttributes<HTMLDivElement>
> = ({ label, children, highlight, ...props }) => {
  const [animateGradientBorder, setAnimateGradientBorder] = useState(false);

  useEffect(() => {
    if (highlight) {
      setAnimateGradientBorder(true);

      const timeout2 = setTimeout(() => {
        setAnimateGradientBorder(false);
      }, 5000);

      return () => {
        clearTimeout(timeout2);
      };
    }
  }, [highlight]);

  return (
    <div
      className={twMerge(
        "border rounded-2xl border-gray-300 pb-2 pt-4 text-p relative bg-white transition-all duration-500",
        highlight ? "border-royal-light" : "",
        animateGradientBorder ? "gradient-border running shadow-md" : ""
      )}
      {...props}
    >
      <label className="space-y-1">
        <span className="text-p pl-4">{label}:</span>
        <div className="block px-1">{children}</div>
      </label>
    </div>
  );
};
