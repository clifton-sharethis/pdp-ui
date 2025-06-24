import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { decamelize } from "humps";
import defaultsDeep from "lodash.defaultsdeep";
import { useState } from "react";

import { API } from "@/lib/services/api";

interface SortBy {
  key: string;
  direction: "asc" | "desc";
}

interface QueryParams {
  search?: string;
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
export interface CrudQuery {
  endpoint: string;
  params: QueryParams;
  options?: {
    keyPrefix?: string[];
    enabled?: boolean;
    transformPayload?: boolean;
  };
}

const defaultCrudQueryParams: QueryParams = {
  page: 1,
};

export function getCrudQueryKey({ endpoint, params, options }: CrudQuery) {
  params = defaultsDeep(params, defaultCrudQueryParams);
  return [...(options?.keyPrefix || [endpoint]), params];
}

export default function useCrudQuery<T>(
  endpoint: string,
  defaultValues: QueryParams = {},
  options?: UseQueryOptions<PaginatedResponse<T>> | CrudQuery["options"]
) {
  const [search, setSearch] = useState<string | undefined>(
    defaultValues?.search
  );
  const [filters, setFilters] = useState<Record<string, string> | undefined>(
    defaultValues?.filters
  );
  const [sortBy, setSortBy] = useState<SortBy | undefined>(
    defaultValues?.sortBy
  );
  const [page, setPage] = useState<number>(defaultValues?.page || 1);

  const query = useQuery<PaginatedResponse<T>>({
    queryKey: getCrudQueryKey({
      endpoint,
      params: {
        filters,
        sortBy,
        page,
        fields: defaultValues?.fields,
      },
      options: options as CrudQuery["options"],
    }),
    queryFn: async () => {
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
        q: search,
      };

      const response = await API.getCrud<T>(
        endpoint,
        apiParams,
        (options as CrudQuery["options"])?.transformPayload
      );

      return {
        ...response,
        numPages: Math.ceil(response.count / ROWS_PER_PAGE),
      };
    },
    ...options,
  });

  return {
    query,
    sortBy,
    setSortBy,
    page,
    setPage,
    filters,
    setFilters,
    search,
    setSearch,
  };
}
