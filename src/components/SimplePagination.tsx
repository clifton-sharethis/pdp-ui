import { twMerge } from "tailwind-merge";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./ShadcnPagination";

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
  maxVisiblePages = 7,
  onPageChange,
}: SimplePaginationProps) {
  const getVisiblePages = (): (number | string)[] => {
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [];
    const halfVisible = Math.floor(maxVisiblePages / 2);

    pages.push(1);

    let startPage = Math.max(2, currentPage - halfVisible + 1);
    let endPage = Math.min(totalPages - 1, currentPage + halfVisible - 1);

    if (currentPage <= halfVisible) {
      endPage = Math.min(totalPages - 1, maxVisiblePages - 1);
    }

    if (currentPage >= totalPages - halfVisible) {
      startPage = Math.max(2, totalPages - maxVisiblePages + 2);
    }

    if (startPage > 2) {
      pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages - 1) {
      pages.push("...");
    }

    if (totalPages > 1) {
      pages.push(totalPages);
    }

    return pages;
  };

  const visiblePages = getVisiblePages();

  return (
    <Pagination className={twMerge("justify-end", className)}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            aria-disabled={currentPage === 1}
            onClick={(e) => {
              e.preventDefault();
              if (currentPage === 1) return;
              onPageChange?.(currentPage - 1);
            }}
          />
        </PaginationItem>
        {visiblePages.map((page, index) => (
          <PaginationItem key={`${page}-${index}`}>
            {page === "..." ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                isActive={currentPage === page}
                onClick={(e) => {
                  e.preventDefault();
                  onPageChange?.(page as number);
                }}
              >
                {page}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            aria-disabled={currentPage === totalPages}
            onClick={(e) => {
              e.preventDefault();
              if (currentPage === totalPages) return;
              onPageChange?.(currentPage + 1);
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
