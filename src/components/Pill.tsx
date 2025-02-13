import { twMerge } from "tailwind-merge";

type Variants =
  | "neutral"
  | "green"
  | "yellow"
  | "blue"
  | "royal"
  | "purple"
  | "pink"
  | "gray";

const variants = {
  neutral: "bg-neutral-100 text-gray-50",
  green: "bg-royal text-gray-50",
  yellow: "bg-yellow-100 text-gray-50",
  blue: "bg-blue-100 text-gray-50",
  purple: "bg-purple-100 text-gray-50",
  pink: "bg-pink-100 text-gray-50",
  gray: "bg-gray-200 text-gray-700",
  royal: "bg-royal-light text-white",
};

export const Pill = ({
  children,
  variant = "royal",
  className,
}: {
  children: React.ReactNode;
  variant?: Variants;
  className?: string;
}) => {
  return (
    <div
      className={twMerge(
        "whitespace-nowrap px-3 py-2 rounded-full !text-p",
        variants[variant],
        className
      )}
    >
      {children}
    </div>
  );
};
