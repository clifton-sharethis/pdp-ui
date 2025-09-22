import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";

export function usePaginationRoute(defaultPage: number = 1) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = useMemo(() => {
    const pageParam = searchParams.get("page");
    const parsed = pageParam ? parseInt(pageParam, 10) : defaultPage;
    return isNaN(parsed) || parsed < 1 ? defaultPage : parsed;
  }, [searchParams, defaultPage]);

  const setPage = useCallback(
    (newPage: number) => {
      setSearchParams((prev) => {
        const newParams = new URLSearchParams(prev);
        if (newPage === 1) {
          newParams.delete("page");
        } else {
          newParams.set("page", newPage.toString());
        }
        return newParams;
      });
    },
    [setSearchParams]
  );

  const resetPage = useCallback(() => {
    setSearchParams((prev) => {
      const newParams = new URLSearchParams(prev);
      newParams.delete("page");
      return newParams;
    });
  }, [setSearchParams]);

  return {
    page,
    setPage,
    resetPage,
  };
}
