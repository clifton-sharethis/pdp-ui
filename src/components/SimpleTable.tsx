import { motion } from "framer-motion";
import get from "lodash.get";
import {
  ArrowDownNarrowWide,
  ArrowDownUp,
  ArrowUpNarrowWide,
  ChevronDown,
} from "lucide-react";
import React from "react";
import { twMerge } from "tailwind-merge";

import { cn } from "@/lib/utils";

import SimpleTooltip from "./SimpleTooltip";
import { Skeleton } from "./Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./Table";
import Button, { ButtonProps } from "./ui/ShadcnButton";

export interface Column<T, K extends keyof T = keyof T> {
  id?: string;
  key: string;
  sortable?: boolean;
  label?: string;
  headClassName?: string;
  cellClassName?: string;
  render?: (value: T[K], formatted: string, row: T) => React.ReactNode;
  format?: (value: T[K]) => string;
  noValueRender?: (row: T) => React.ReactNode;
  onActionTrigger?: (actionId: string) => void;
}

export interface RowAction<T> {
  id?: string;
  icon?: React.ReactNode;
  tooltip?: string | ((row: T) => string);
  hidden?: (row: T) => boolean;
}

export interface SortBy {
  key: string;
  direction: "asc" | "desc";
}

export interface SimpleTableProps<T> {
  className?: string;
  headerClassName?: string;
  loading?: boolean;
  loadingSkeletonCount?: number;
  error?: string;
  emptyMessage?: string;
  data?: T[];
  columns: Column<T>[];
  actions?: RowAction<T>[];
  sortedBy?: SortBy;
  rowDetailsDisabled?: (number | null)[];
  rowDetailsOpen?: number | null;
  onRowDetailsOpenChange?: (index: number | null, open: boolean) => void;
  rowDetailsConfig?: {
    render: (row: T) => React.ReactNode;
  };
  onSortedByChange?: (sortBy: SortBy) => void;
  onActionTrigger?: (actionId: string, row: T) => void;
  onRowClick?: (row: T) => void;
}

export default function SimpleTable<T extends Record<string, unknown>>({
  className,
  headerClassName,
  columns,
  actions,
  loading,
  loadingSkeletonCount = 5,
  error,
  emptyMessage = "No data",
  data,
  sortedBy,
  rowDetailsDisabled,
  rowDetailsOpen,
  rowDetailsConfig,
  onSortedByChange,
  onActionTrigger,
  onRowClick,
  onRowDetailsOpenChange,
}: SimpleTableProps<T>) {
  const detailsColSpan =
    columns.length +
    (rowDetailsConfig?.render ? 1 : 0) +
    (actions ? 1 : 0);

  const hasValueToRender = (value: unknown) => {
    return (
      (value != null &&
        (["string", "number", "boolean"].includes(typeof value) ||
          (Array.isArray(value) && value.length > 0))) ||
      (typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        Object.keys(value).length > 0)
    );
  };

  const noValueRender = () => (
    <span className="text-sm text-neutral-300 italic">—</span>
  );

  return (
    <div className="m-4 mb-auto px-0.5 py-0.5 border rounded-lg w-[calc(100%-2rem)] min-w-fit">
      <Table className={className} data-testid="simple-table">
        <TableHeader
          className={twMerge("sticky z-10 top-0 bg-white", headerClassName)}
          data-testid="simple-table-header"
        >
          <TableRow className="group/row hover:!bg-inherit">
            {rowDetailsConfig?.render && <TableHead className="w-10" />}
            {columns.map((column) => (
              <TableHead
                key={column.id ?? column.key}
                className={twMerge(
                  "font-semibold whitespace-nowrap",
                  column.headClassName
                )}
                data-testid={`column-header-${column.id ?? column.key}`}
              >
                <div className="flex items-center gap-2">
                  {column.label || column.key}{" "}
                  {column.sortable &&
                    (sortedBy?.key === column.key ? (
                      sortedBy.direction === "asc" ? (
                        <SimpleTooltip
                          value="Sort descending"
                          side="bottom"
                          asChild
                        >
                          <SimpleTableButton
                            data-testid={`sort-button-${column.key}-asc`}
                            className="bg-neutral-500"
                            variant="ghost"
                            disabled={loading}
                            onClick={() =>
                              onSortedByChange?.({
                                key: column.key,
                                direction: "desc",
                              })
                            }
                          >
                            <ArrowDownNarrowWide size={14} />
                          </SimpleTableButton>
                        </SimpleTooltip>
                      ) : (
                        <SimpleTooltip
                          value="Sort ascending"
                          side="bottom"
                          asChild
                        >
                          <SimpleTableButton
                            data-testid={`sort-button-${column.key}-desc`}
                            className="bg-neutral-500"
                            variant="ghost"
                            disabled={loading}
                            onClick={() =>
                              onSortedByChange?.({
                                key: column.key,
                                direction: "asc",
                              })
                            }
                          >
                            <ArrowUpNarrowWide size={14} />
                          </SimpleTableButton>
                        </SimpleTooltip>
                      )
                    ) : (
                      <SimpleTooltip
                        value="Sort ascending"
                        side="bottom"
                        asChild
                      >
                        <SimpleTableButton
                          data-testid={`sort-button-${column.key}`}
                          variant="ghost"
                          disabled={loading}
                          onClick={() =>
                            onSortedByChange?.({
                              key: column.key,
                              direction: "asc",
                            })
                          }
                        >
                          <ArrowDownUp size={14} />
                        </SimpleTableButton>
                      </SimpleTooltip>
                    ))}
                </div>
              </TableHead>
            ))}
            {actions && <TableHead></TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody data-testid="simple-table-body">
          {loading ? (
            new Array(loadingSkeletonCount || 10).fill(0).map((_, index) => (
              <TableRow key={index}>
                {rowDetailsConfig?.render && (
                  <TableCell className="w-10">
                    <Skeleton className="w-5 h-5 rounded-full" />
                  </TableCell>
                )}
                {columns.map((column) => {
                  return (
                    <TableCell
                      key={column.id ?? column.key}
                      className={column.cellClassName}
                    >
                      <Skeleton className="w-full h-8" />
                    </TableCell>
                  );
                })}
                {actions && (
                  <TableCell className="flex gap-2">
                    {actions.map((_action, index) => (
                      <Skeleton key={index} className="w-8 h-8" />
                    ))}
                  </TableCell>
                )}
              </TableRow>
            ))
          ) : error ? (
            <TableRow data-testid="error-row">
              <TableCell colSpan={columns.length || 1} className="text-red-600">
                {error}
              </TableCell>
            </TableRow>
          ) : !data?.length ? (
            <TableRow data-testid="empty-row">
              <TableCell colSpan={columns.length || 1}>
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, index) => {
              const renderRowDetails = rowDetailsConfig?.render;
              const isExpansionEnabled =
                !!renderRowDetails && !rowDetailsDisabled?.includes(index);
              const isExpanded =
                isExpansionEnabled && rowDetailsOpen === index;
              const isLastRow = index === data.length - 1;

              return (
              <React.Fragment key={index}>
              <TableRow
                className={cn(
                  "group/row align-middle",
                  onRowClick && "cursor-pointer",
                  isExpanded && "border-b-0",
                  isLastRow && !isExpanded && "border-b-0"
                )}
                onClick={onRowClick && (() => onRowClick(row))}
                data-testid={`table-row-${index}`}
              >
                {rowDetailsConfig?.render && (
                  <TableCell className="w-10">
                    {isExpansionEnabled && (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={
                          isExpanded
                            ? "Collapse row details"
                            : "Expand row details"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onRowDetailsOpenChange?.(
                            isExpanded ? null : index,
                            !isExpanded
                          );
                        }}
                        className="inline-flex cursor-pointer items-center justify-center"
                      >
                        <ChevronDown
                          size={20}
                          className={cn(
                            "transition-transform",
                            isExpanded && "-rotate-180"
                          )}
                        />
                      </button>
                    )}
                  </TableCell>
                )}
                {columns.map((column) => {
                  const formatFn = column.format || ((value) => `${value}`);
                  const renderFn =
                    column.render || ((_value, formatted) => formatted);
                  const columnValue = get(row, column.key);

                  return (
                    <TableCell
                      key={column.id ?? column.key}
                      className={twMerge(
                        "whitespace-nowrap align-top pt-5",
                        column.cellClassName
                      )}
                    >
                      {hasValueToRender(columnValue)
                        ? renderFn(columnValue, formatFn(columnValue), row)
                        : column.noValueRender
                        ? column.noValueRender(row)
                        : noValueRender()}
                    </TableCell>
                  );
                })}
                {actions && (
                  <TableCell>
                    <div className="flex gap-2">
                      {actions.map((action, index) => {
                        if (loading)
                          return <Skeleton key={index} className="w-8 h-8" />;

                        if (action.hidden?.(row)) return null;

                        if (!action.id)
                          return <div key={index} className="w-8 h-8" />;

                        const button = (
                          <SimpleTableButton
                            key={index}
                            data-testid={`action-button-${action.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onActionTrigger?.(action.id!, row);
                            }}
                          >
                            {action.icon}
                          </SimpleTableButton>
                        );
                        return action.tooltip ? (
                          <SimpleTooltip
                            key={index}
                            value={typeof action.tooltip === 'function' ? action.tooltip(row) : action.tooltip}
                            asChild
                          >
                            {button}
                          </SimpleTooltip>
                        ) : (
                          button
                        );
                      })}
                    </div>
                  </TableCell>
                )}
              </TableRow>
              {isExpansionEnabled && renderRowDetails && (
                <TableRow
                  className={cn(
                    "hover:!bg-transparent",
                    !isExpanded && "border-b-0"
                  )}
                  data-testid={`table-row-${index}-details`}
                >
                  <TableCell colSpan={detailsColSpan} className="p-0">
                    <motion.div
                      initial={false}
                      animate={{
                        height: isExpanded ? "auto" : 0,
                        opacity: isExpanded ? 1 : 0,
                      }}
                      transition={{
                        height: { duration: 0.2, ease: "easeOut" },
                        opacity: { duration: 0.2, ease: "easeInOut" },
                      }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className="pl-16 pr-4 pb-4 text-gray-500">
                        {renderRowDetails(row)}
                      </div>
                    </motion.div>
                  </TableCell>
                </TableRow>
              )}
              </React.Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

const SimpleTableButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, className, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        className={twMerge("w-8 h-8 p-1.5", className)}
        variant="icon"
        size="icon"
        {...props}
      >
        {children}
      </Button>
    );
  }
);

SimpleTableButton.displayName = "SimpleTableButton";
