"use client";

import { useCallback, useEffect, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import useSWR from "swr";

import type { ErrorPayload } from "@/domain/error";
import type { OffsetPage } from "@/domain/offset";
import { parseOffsetListQuery } from "@/lib/offset-list-query";
import { getNextSortState } from "@/lib/sort-cycle";
import { fetcher } from "@/client/fetcher";
import { useOffsetListKey } from "@/client/hooks/useOffsetListKey";

interface UseOffsetTableListOptions<S extends string> {
  endpoint: string;
  sortKeys: readonly S[];
}

const useOffsetTableList = <T, S extends string>({
  endpoint,
  sortKeys,
}: UseOffsetTableListOptions<S>) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryState = parseOffsetListQuery(searchParams, { sortKeys });
  const { page, q, sortState, namesToRemove } = queryState;

  // 기본값이나 허용되지 않은 값은 SWR key에서 정규화한다.
  // URL은 다음 조작 때 함께 정리한다.
  const cleanupKey = namesToRemove.join("\0");
  const key = useOffsetListKey({ endpoint, sortKeys });

  // 첫 데이터는 서버가 넘긴 cacheData로 받고, key 변경은 transition으로 이전 행을 유지한다.
  const [isPending, startTransition] = useTransition();
  const { data, mutate } = useSWR<
    OffsetPage<T>,
    ErrorPayload,
    string,
    { suspense: true }
  >(key, fetcher, { suspense: true });

  const createHref = useCallback(
    (update: (nextParams: URLSearchParams) => void) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      if (cleanupKey) {
        cleanupKey.split("\0").forEach((name) => nextParams.delete(name));
      }
      update(nextParams);
      const query = nextParams.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [cleanupKey, pathname, searchParams],
  );

  // 뒤로 가기로 이전 페이지를 복원하되 검색·정렬 변경은 이력에 쌓지 않는다.
  const setPage = useCallback(
    (nextPage: number) => {
      const href = createHref((nextParams) => {
        if (nextPage <= 1) nextParams.delete("page");
        else nextParams.set("page", String(nextPage));
      });
      startTransition(() => window.history.pushState(null, "", href));
    },
    [createHref],
  );

  const setSearch = useCallback(
    (nextSearch: string) => {
      const href = createHref((nextParams) => {
        const trimmedSearch = nextSearch.trim();
        nextParams.delete("page");
        if (trimmedSearch) nextParams.set("q", trimmedSearch);
        else nextParams.delete("q");
      });
      startTransition(() => window.history.replaceState(null, "", href));
    },
    [createHref],
  );

  const toggleSort = useCallback(
    (nextSort: S) => {
      const nextState = getNextSortState(sortState, nextSort);
      const href = createHref((nextParams) => {
        nextParams.delete("page");
        if (nextState) {
          nextParams.set("sort", nextState.key);
          nextParams.set("direction", nextState.direction);
        } else {
          nextParams.delete("sort");
          nextParams.delete("direction");
        }
      });
      startTransition(() => window.history.replaceState(null, "", href));
    },
    [createHref, sortState],
  );

  useEffect(() => {
    if (data.page !== page) return;

    if (data.total === 0 && page > 1) {
      const href = createHref((nextParams) => nextParams.delete("page"));
      window.history.replaceState(null, "", href);
      return;
    }

    if (data.totalPages > 0 && page > data.totalPages) {
      const href = createHref((nextParams) =>
        nextParams.set("page", String(data.totalPages)),
      );
      window.history.replaceState(null, "", href);
    }
  }, [createHref, data, page]);

  return {
    data,
    query: { page, q, sortState },
    status: { isPending },
    setPage,
    setSearch,
    toggleSort,
    refresh: mutate,
  };
};

export { useOffsetTableList };
export type { UseOffsetTableListOptions };
