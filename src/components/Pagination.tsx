import classNames from "classnames";
import Select from "react-select";

import IconButton from "./IconButton";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  className?: string;
  pages?: number;
  curr?: number;
  onPageChange?: (newPage: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({
  className,
  pages = 1,
  curr = 1,
  onPageChange,
}) => {
  const options = new Array(pages)
    .fill(0)
    .map((_, index) => ({ label: index + 1, value: index + 1 }));

  return (
    <div className={classNames("flex flex-row items-center gap-2", className)}>
      <IconButton disabled={curr <= 1} onClick={() => onPageChange?.(curr - 1)}>
        <ChevronLeft />
      </IconButton>
      <Select
        options={options}
        value={{ label: curr, value: curr }}
        onChange={(option) => option && onPageChange?.(option.value as number)}
      />
      of {pages}
      <IconButton
        disabled={pages - curr <= 0}
        onClick={() => onPageChange?.(curr + 1)}
      >
        <ChevronRight />
      </IconButton>
    </div>
  );
};

export default Pagination;
