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
  limit?: number;
}

export type PaginatedResponse<T> = {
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

export default function useCrudQuery<T, TResult = T>(
  endpoint: string,
  defaultValues: QueryParams = {},
  options?: Omit<
    UseQueryOptions<PaginatedResponse<T>, Error, PaginatedResponse<TResult>>,
    "queryKey" | "queryFn"
  > &
    CrudQuery["options"]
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

  // Separate CRUD-specific options
  const crudOptions: CrudQuery["options"] = {
    keyPrefix: options?.keyPrefix,
    enabled: options?.enabled,
    transformPayload: options?.transformPayload,
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { keyPrefix, transformPayload, ...queryOptions } = options || {};

  const query = useQuery<PaginatedResponse<T>, Error, PaginatedResponse<TResult>>({
    queryKey: getCrudQueryKey({
      endpoint,
      params: {
        search,
        filters,
        sortBy,
        page,
        fields: defaultValues?.fields,
        limit: defaultValues?.limit,
      },
      options: crudOptions,
    }),
    queryFn: async () => {
      const sort = sortBy?.key
        ? decamelize(`${sortBy.key},${sortBy.direction === "desc" ? -1 : 1}`)
        : undefined;

      const limit = defaultValues?.limit ?? ROWS_PER_PAGE;

      const apiParams = {
        ...Object.entries(filters || []).reduce(
          (result, [key, value]) => ({ ...result, [decamelize(key)]: value }),
          {}
        ),
        limit,
        fields: defaultValues?.fields,
        skip: (page - 1) * limit,
        sort,
        q: search,
      };

      const response = await API.getCrud<T>(
        endpoint,
        apiParams,
        crudOptions.transformPayload
      );

      return {
        ...response,
        numPages: Math.ceil(response.count / limit),
      };
    },
    ...queryOptions,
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
