
import { cn } from "@/lib/utils"; // assuming you have your `cn` utility

interface PopoverMenuInputItemProps {
  label: string;
  value?: string;
  onChange?: (value: string) => void;
}

const PopoverMenuInputItem = ({
  label,
  value = "",
  onChange,
}: PopoverMenuInputItemProps) => {
  return (
    <div
      className={cn(
        "select-none cursor-pointer flex items-center gap-2 px-4 py-2 h-10 text-left justify-between whitespace-nowrap outline-none hover:bg-neutral-500 hover:text-neutral-100 ring-royal-100 focus-visible:ring-2 ml-0.5 w-[calc(100%-0.25rem)] text-sm rounded-md font-normal truncate"
      )}
    >
      <span >{label}</span>
      <input
        type="text"
        value={value}
        placeholder="Enter value..."
        onChange={(e) => { onChange?.(e.target.value); }}
        className="ml-2 px-2 py-1 rounded border border-neutral-300 text-sm focus:outline-none focus:border-[1px]  focus:border-royal-100 disabled:opacity-50"
      />
    </div>
  );
};

export default PopoverMenuInputItem;
