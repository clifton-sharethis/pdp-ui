import classNames from "classnames";
import Image from "next/image";

interface MetricHighlightCardProps {
  value: string;
  icon: string;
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
      <div className="w-14 h-14 grid place-items-center rounded-full border-2 border-dashed border-currentColor">
        <Image width={24} height={24} src={icon} alt={`${label} symbol`} />
      </div>

      <div className="">
        <h3 className="text-h3 sb">{value}</h3>
        <p className="text-h5">{label}</p>
      </div>
    </div>
  );
};

export default MetricHighlightCard;
