import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { useState } from "react";

interface SortBy {
  key: string;
  direction: "asc" | "desc";
}

interface QueryParams {
  sortBy?: SortBy;
  page?: number;
  fields?: string[];
  filters?: Record<string, string>;
}

type PaginatedResponse<T extends Record<string, unknown>> = {
  items: T[];
  count: number;
  numPages: number;
};

export const ROWS_PER_PAGE = 10;

export default function useInMemoryCrudQuery<T extends Record<string, unknown>>(
  data: T[],
  defaultValues: QueryParams,
  options?: UseQueryOptions<PaginatedResponse<T>>
) {
  const [filters, setFilters] = useState<Record<string, string>>(
    defaultValues?.filters || {}
  );
  const [sortBy, setSortBy] = useState<SortBy | undefined>(
    defaultValues?.sortBy
  );
  const [page, setPage] = useState<number>(defaultValues?.page || 1);

  const query = useQuery<PaginatedResponse<T>>({
    queryKey: [options?.queryKey, filters, sortBy, page, defaultValues?.fields],
    queryFn: () => {
      let filteredData = [...data];

      // Apply filters
      Object.entries(filters).forEach(([key, value]) => {
        filteredData = filteredData.filter((item: T) =>
          String(item[key]).toLowerCase().includes(String(value).toLowerCase())
        );
      });

      // Apply sorting
      if (sortBy) {
        filteredData.sort((a: T, b: T) => {
          const aValue = a[sortBy.key as keyof T];
          const bValue = b[sortBy.key as keyof T];
          const compareResult = aValue > bValue ? 1 : -1;
          return sortBy.direction === "desc" ? -compareResult : compareResult;
        });
      }

      // Apply pagination
      const start = (page - 1) * ROWS_PER_PAGE;
      const paginatedItems = filteredData.slice(start, start + ROWS_PER_PAGE);

      return {
        items: paginatedItems,
        count: filteredData.length,
        numPages: Math.ceil(filteredData.length / ROWS_PER_PAGE),
      };
    },
    ...options,
  });

  return { query, sortBy, setSortBy, page, setPage, filters, setFilters };
}
