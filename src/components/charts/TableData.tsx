import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  SortAsc,
  SortDesc,
} from "lucide-react";
import { useMemo, useState } from "react";
import { twMerge } from "tailwind-merge";

import { GRAPH_TYPES } from "@/lib/pptx-export/types";

import Checkbox from "../Checkbox";
import IconButton from "../IconButton";

const SortButton = ({
  currentSort,
  sortKey,
}: {
  currentSort: string;
  sortKey: string;
}) => {
  const [sorted, direction] = currentSort.split(",");
  const isSorted = sorted === sortKey;

  return (
    <IconButton
      className={twMerge(
        "hover:bg-royal-300 group-hover:bg-royal-300 p-0 rounded-sm",
        isSorted && "bg-royal-200/20"
      )}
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

interface Datum {
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [x: string]: any;
}

interface TableDataProps<T extends Datum> {
  width: string | number;
  height: string | number;
  headers: {
    label: string;
    key: keyof T;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    format?: (value: any) => string;
  }[];
  data: T[];
  selectedKeys: string[];
  onSelectKeys: (keys: string[]) => void;
  isLoading?: boolean;
  initialSort?: string;
  onSortChange?: (sort: string | null) => void;
  searchTerm?: string;
}

const TableData = <T extends Datum>({
  width,
  height,
  data,
  headers,
  selectedKeys,
  onSelectKeys,
  isLoading,
  initialSort,
  onSortChange,
  searchTerm = "",
}: TableDataProps<T>) => {
  const [sort, setSort] = useState<string | null>(initialSort ?? null);

  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return data;

    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      headers.some((header) => {
        const raw = row[header.key];
        if (raw === null || raw === undefined) return false;
        const formatted = header.format ? header.format(raw) : String(raw);
        return formatted.toLowerCase().includes(term);
      })
    );
  }, [data, searchTerm, headers]);

  const sortedData = useMemo(() => {
    if (!sort) {
      return filteredData;
    }

    const [sortKey, direction] = sort.split(",");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return [...filteredData].sort((a: any, b: any) => {
      if (a[sortKey] < b[sortKey]) {
        return direction === "-1" ? 1 : -1;
      }
      if (a[sortKey] > b[sortKey]) {
        return direction === "-1" ? -1 : 1;
      }
      return 0;
    });
  }, [filteredData, sort]);

  const [page, setPage] = useState(1);
  const pageSize = 50;
  const maxPage = Math.max(1, Math.ceil(filteredData.length / pageSize));

  const curPage = useMemo(
    () => sortedData.slice((page - 1) * pageSize, page * pageSize),
    [sortedData, page]
  );

  const handlePrevPage = () => {
    setPage((prev) => {
      if (prev === 1) return prev;
      return prev - 1;
    });
  };

  const handleNextPage = () => {
    setPage((prev) => {
      if (prev === maxPage) return prev;
      return prev + 1;
    });
  };

  const handleSortChange = (key: string) => {
    const [sortKey, direction] = sort?.split(",") || [];
    const isSorted = sortKey === key;
    const newSort = `${key},${isSorted ? (direction === "-1" ? "1" : "-1") : "-1"}`;
    setSort(newSort);
    setPage(1);
    onSortChange?.(newSort);
  };

  return (
    <div
      className="overflow-auto custom-scrollbar rounded-b-md relative"
      data-graph-type={GRAPH_TYPES.TABLE}
      style={{
        maxWidth: width,
        maxHeight: height,
      }}
    >
      <table
        className="min-w-full border-collapse"
      >
        <thead className="sticky top-0 shadow-sm">
          <tr className="">
            <th className="pl-6 py-2 border-b border-gray-200 bg-white pt-4">
              <Checkbox
                label=""
                value=""
                name=""
                checked={selectedKeys.length > 0}
                onChange={(e) => {
                  if (e.target.checked) {
                    onSelectKeys(filteredData.map(({ key }) => key));
                    return;
                  }
                  onSelectKeys([]);
                }}
              />
            </th>
            {headers.map((header, index) => (
              <th
                key={index}
                className={twMerge(
                  "px-4 py-2 border-b border-gray-200 bg-white pt-4",
                  index === 0 && "pl-0"
                )}
                data-graph-header={header.label}
              >
                <div
                  className="flex items-center gap-1 group cursor-pointer select-none whitespace-nowrap"
                  onClick={() => handleSortChange(String(header.key))}
                >
                  {header.label}
                  <SortButton
                    currentSort={sort || ""}
                    sortKey={String(header.key)}
                  />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {isLoading ? (
          <tbody>
            <tr>
              <td colSpan={headers.length + 1}>
                <span className="py-24 grid place-items-center px-4 w-full h-full">
                  <Loader2 className="animate-spin text-royal" />
                </span>
              </td>
            </tr>
          </tbody>
        ) : (
          <tbody>
            {curPage.map((datum, rowIndex) => (
              <tr
                key={rowIndex}
                data-graph-row
                className={twMerge(
                  "group",
                  rowIndex % 2 ? "bg-neutral-600" : ""
                )}
                onClick={(e) => {
                  if (e.target instanceof HTMLTableCellElement) {
                    const checkbox = e.target.parentElement?.querySelector(
                      "input[type=checkbox]"
                    ) as HTMLInputElement;
                    if (checkbox) {
                      checkbox.click();
                    }
                  }
                }}
              >
                <td
                  className={twMerge(
                    "pl-6 py-2 border-b border-gray-200 max-w-md text-small",
                    rowIndex === curPage.length - 1 && "border-b-0"
                  )}
                >
                  <Checkbox
                    checked={selectedKeys.includes(datum.key)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onSelectKeys([...selectedKeys, datum.key]);
                        return;
                      }
                      onSelectKeys(
                        selectedKeys.filter((key) => key !== datum.key)
                      );
                    }}
                  />
                </td>

                {headers.map(({ key, format }, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={twMerge(
                      "px-4 py-2 border-b border-gray-200 max-w-md text-p",
                      cellIndex === 0 && "pl-0",
                      rowIndex === curPage.length - 1 && "border-b-0"
                    )}
                    data-graph-value={datum[key]}
                  >
                    {datum[key] === "null" || datum[key] === null
                      ? "-"
                      : format?.(datum[key]) || datum[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        )}
      </table>
      {!isLoading && (
        <div className="sticky bg-white w-full py-2 shadow-md border-t border-neutral-400 rounded-bl-md bottom-0 flex items-center justify-end px-2">
          <div className="flex flex-row items-center gap-2">
            <IconButton disabled={page <= 1} onClick={handlePrevPage}>
              <ChevronLeft />
            </IconButton>
            {page} of {maxPage}
            <IconButton disabled={maxPage === page} onClick={handleNextPage}>
              <ChevronRight />
            </IconButton>
          </div>
        </div>
      )}
    </div>
  );
};

export default TableData;
