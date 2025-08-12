import classNames from "classnames";

interface MetricHighlightCardProps {
  value: string;
  icon: React.ReactNode;
  label?: string;
  className?: string;
}

const MetricHighlightCard = ({
  value,
  label,
  icon,
  className,
}: MetricHighlightCardProps) => {
  return (
    <div
      className={classNames(
        "bg-neutral-600 rounded-2xl px-4 py-3 flex items-center justify-center gap-4",
        className
      )}
    >
      <div className="">
        <h3 className="text-h3 sb">{value}</h3>
        <p className="text-h5">{label}</p>
      </div>

      <div className="w-14 h-14 grid place-items-center rounded-full">
        {icon}
      </div>
    </div>
  );
};

export default MetricHighlightCard;
