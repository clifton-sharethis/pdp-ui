import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

export type StatusMessageVariant = "error" | "warning" | "info";

interface StatusMessageProps {
  variant: StatusMessageVariant;
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}

const variantStyles = {
  error: {
    containerColors: "border-red-100 text-red-400",
    backgroundColors: "bg-red-200",
  },
  warning: {
    containerColors: "border-yellow-100 text-yellow-400",
    backgroundColors: "bg-yellow-200",
  },
  info: {
    containerColors: "border-royal-100 text-royal-50",
    backgroundColors: "bg-neutral-600",
  },
};

export function StatusMessage({
  variant,
  icon: Icon,
  title,
  description,
  children,
}: StatusMessageProps) {
  const styles = variantStyles[variant];

  return (
    <div className="w-full h-full flex flex-col gap-4 items-center justify-center">
      <div
        className={`border-2 ${styles.containerColors} border-dashed rounded-full p-2`}
      >
        <div
          className={`border-2 ${styles.containerColors} border-double rounded-full p-6 ${styles.backgroundColors}`}
        >
          <Icon size={32} />
        </div>
      </div>
      <h3 className="text-h3">{title}</h3>
      {description && (
        <p className="text-p text-center max-w-md">{description}</p>
      )}
      {children}
    </div>
  );
}
