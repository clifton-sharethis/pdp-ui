import { twMerge } from "tailwind-merge";

function SliderCircles({
  className,
  count,
  active,
}: {
  count: number;
  active: number;
  className?: string;
}) {
  return (
    <div className={twMerge("inline-flex gap-1 items-center", className)}>
      {Array.from({ length: count }, (_, i) => i).map((i) => (
        <div
          className={twMerge(
            "w-2 h-2 rounded-full bg-gray-300",
            i === active && "bg-gray-500"
          )}
          key={i}
        />
      ))}
    </div>
  );
}

export default SliderCircles;
