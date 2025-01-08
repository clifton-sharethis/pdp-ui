import { useState } from "react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { decamelize } from "humps";

import { API } from "../lib/services/api";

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

type PaginatedResponse<T> = {
  items: T[];
  count: number;
  numPages: number;
};

export const ROWS_PER_PAGE = 10;

export default function useCrudQuery<T>(
  endpoint: string,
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
    queryKey: [endpoint, filters, sortBy, page, defaultValues?.fields],
    queryFn: async () => {
      try {
        const sort = sortBy?.key
          ? decamelize(`${sortBy.key},${sortBy.direction === "desc" ? -1 : 1}`)
          : undefined;

        const apiParams = {
          ...Object.entries(filters || []).reduce(
            (result, [key, value]) => ({ ...result, [decamelize(key)]: value }),
            {}
          ),
          limit: ROWS_PER_PAGE,
          fields: defaultValues?.fields,
          skip: (page - 1) * ROWS_PER_PAGE,
          sort,
        };

        const response = await API.getCrud<T>(endpoint, apiParams);

        return {
          ...response,
          numPages: Math.ceil(response.count / ROWS_PER_PAGE),
        };
      } catch (error) {
        throw error;
      }
    },
    ...options,
  });

  return { query, sortBy, setSortBy, page, setPage, filters, setFilters };
}
