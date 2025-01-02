import React from "react";
import { twMerge } from "tailwind-merge";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/ui/ShadcnPagination";

interface SimplePaginationProps {
  className?: string;
  totalPages: number;
  currentPage: number;
  maxVisiblePages?: number;
  onPageChange?: (page: number) => void;
}

export default function SimplePagination({
  className,
  totalPages,
  currentPage = 1,
  maxVisiblePages = Number.MAX_SAFE_INTEGER,
  onPageChange,
}: SimplePaginationProps) {
  const [visiblePages] = React.useState<number[]>(
    new Array(Math.min(totalPages, maxVisiblePages))
      .fill(0)
      .map((_, i) => i + 1)
  );

  return (
    <Pagination className={twMerge("justify-end", className)}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            aria-disabled={false}
            onClick={() => {
              if (currentPage === 1) return;
              onPageChange?.(currentPage - 1);
            }}
          />
        </PaginationItem>
        {visiblePages.map((page) => (
          <PaginationItem key={page}>
            <PaginationLink
              href="#"
              isActive={currentPage === page}
              onClick={() => onPageChange?.(page)}
            >
              {page}
            </PaginationLink>
          </PaginationItem>
        ))}
        {maxVisiblePages < totalPages && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}
        <PaginationItem>
          <PaginationNext
            onClick={() => {
              if (currentPage === totalPages) return;
              onPageChange?.(currentPage + 1);
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
