"use client";

import { useCallback, useEffect, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import useSWR from "swr";

import type { ErrorPayload } from "@/domain/error";
import type { OffsetList } from "@/domain/offset";
import {
  parseOffsetListQuery,
  type OffsetListParamSpec,
} from "@/lib/offset-list-query";
import { getNextSortState } from "@/lib/sort-cycle";
import { fetcher } from "@/client/fetcher";
import { useOffsetListKey } from "@/client/hooks/useOffsetListKey";

interface UseOffsetTableListOptions<
  S extends string,
  P extends OffsetListParamSpec,
> {
  endpoint: string;
  sortKeys: readonly S[];
  params?: P | undefined;
}

const useOffsetTableList = <
  T,
  S extends string,
  P extends OffsetListParamSpec = Record<never, never>,
>({
  endpoint,
  sortKeys,
  params: paramSpec,
}: UseOffsetTableListOptions<S, P>) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryState = parseOffsetListQuery<S, P>(searchParams, {
    sortKeys,
    ...(paramSpec === undefined ? {} : { params: paramSpec }),
  });
  const { page, q, sortState, params, namesToRemove } = queryState;
  const isFiltered =
    q !== "" || Object.values(params).some((value) => value !== null);

  // 기본값이나 허용되지 않은 값은 SWR key에서 정규화한다.
  // URL은 다음 조작 때 함께 정리한다.
  const cleanupKey = namesToRemove.join("\0");
  const key = useOffsetListKey<S, P>({ endpoint, sortKeys, params: paramSpec });

  // 조건 없는 첫 목록은 서버가 넘긴 SWR fallback으로 받고, key 변경은 transition으로 이전 행을 유지한다.
  const [isPending, startTransition] = useTransition();
  const { data: list, mutate } = useSWR<
    OffsetList<T>,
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

  // 뒤로 가기로 이전 페이지를 복원하되 검색·정렬·필터 변경은 이력에 쌓지 않는다.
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

  const setParam = useCallback(
    <K extends keyof P & string>(name: K, value: P[K][number] | null) => {
      const href = createHref((nextParams) => {
        nextParams.delete("page");
        if (value === null) nextParams.delete(name);
        else nextParams.set(name, value);
      });
      startTransition(() => window.history.replaceState(null, "", href));
    },
    [createHref],
  );

  useEffect(() => {
    if (list.page !== page) return;

    if (list.total === 0 && page > 1) {
      const href = createHref((nextParams) => nextParams.delete("page"));
      window.history.replaceState(null, "", href);
      return;
    }

    if (list.totalPages > 0 && page > list.totalPages) {
      const href = createHref((nextParams) =>
        nextParams.set("page", String(list.totalPages)),
      );
      window.history.replaceState(null, "", href);
    }
  }, [createHref, list, page]);

  return {
    list,
    query: { page, q, sortState, params, isFiltered },
    status: { isPending },
    setPage,
    setSearch,
    toggleSort,
    setParam,
    refresh: mutate,
  };
};

export { useOffsetTableList };
export type { UseOffsetTableListOptions };
