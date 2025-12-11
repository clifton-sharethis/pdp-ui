import { useState } from "react";
import SimplePopover from "@/components/SimplePopover";
import Button from "@/components/ui/ShadcnButton";
import { cn } from "@/lib/utils";

export type SortKey = "name" | "updatedAt";
export type SortDirection = 1 | -1;

export type AudienceSort = {
  key: SortKey;
  direction: SortDirection;
};

type AudienceSortPopoverProps = {
  trigger: React.ReactNode;
  value: AudienceSort;
  onChange: (next: AudienceSort) => void;
};

export default function AudienceSortPopover({
  trigger,
  value,
  onChange,
}: AudienceSortPopoverProps) {
  // Local mirror to provide immediate visual feedback
  const [local, setLocal] = useState<AudienceSort>(value);

  const apply = (next: AudienceSort) => {
    setLocal(next);
    onChange(next);
  };

  return (
    <SimplePopover trigger={trigger} className="p-3 w-72">
      <div className="flex flex-col gap-2 m-2">
        <div className="text-lg font-semibold px-1">Sort by</div>
        <Button
          variant="ghost"
          className={cn(
            "justify-start h-9 rounded-lg text-sm",
            local.key === "updatedAt" && local.direction === -1
              ? "bg-royal/10 text-royal"
              : "text-neutral-700"
          )}
          onClick={() => apply({ key: "updatedAt", direction: -1 })}
        >
          Updated Recently
        </Button>
        {/* <Button
          variant="ghost"
          className={cn(
            "justify-start h-9 rounded-lg text-sm",
            local.key === "updatedAt" && local.direction === 1
              ? "bg-royal/10 text-royal"
              : "text-neutral-700"
          )}
          onClick={() => apply({ key: "updatedAt", direction: 1 })}
        >
          Updated Earlier
        </Button> */}
        <Button
          variant="ghost"
          className={cn(
            "justify-start h-9 rounded-lg text-sm",
            local.key === "name" && local.direction === 1
              ? "bg-royal/10 text-royal"
              : "text-neutral-700"
          )}
          onClick={() => apply({ key: "name", direction: 1 })}
        >
          Name A–Z
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "justify-start h-9 rounded-lg text-sm",
            local.key === "name" && local.direction === -1
              ? "bg-royal/10 text-royal"
              : "text-neutral-700"
          )}
          onClick={() => apply({ key: "name", direction: -1 })}
        >
          Name Z–A
        </Button>
      </div>
    </SimplePopover>
  );
}
