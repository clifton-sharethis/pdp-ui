import { ArrowDownUp, SortAsc, SortDesc } from "lucide-react";
import { twMerge } from "tailwind-merge";

import IconButton from "./IconButton";

const SortButton = ({
  label,
  currentSort,
  sortKey,
  onSortChange,
}: {
  label: string;
  currentSort: string;
  sortKey: string;
  onSortChange: (sort: string) => void;
}) => {
  const [sorted, direction] = currentSort.split(",");
  const isSorted = sorted === sortKey;

  const handleSortChange = () => {
    onSortChange(
      `${sortKey},${isSorted ? (direction === "-1" ? "1" : "-1") : "-1"}`
    );
  };

  return (
    <IconButton
      className={twMerge(
        "hover:bg-royal-300 p-0 rounded-sm",
        isSorted && "bg-royal-200/20"
      )}
      tooltip={`Sort by "${label}" ${
        direction
          ? direction === "1"
            ? "descending"
            : "ascending"
          : "ascending"
      }`}
      onClick={handleSortChange}
    >
      {isSorted ? (
        direction === "-1" ? (
          <SortAsc size={16} />
        ) : (
          <SortDesc size={16} />
        )
      ) : (
        <ArrowDownUp size={16} />
      )}
    </IconButton>
  );
};

export default SortButton;
