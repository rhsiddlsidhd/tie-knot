"use client";

import { useCallback, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import {
  buildOffsetListKey,
  parseOffsetListQuery,
  type OffsetListParamSpec,
} from "@/lib/offset-list-query";
import { getNextSortState } from "@/lib/sort-cycle";

interface UseOffsetListQueryOptions<
  S extends string,
  P extends OffsetListParamSpec,
> {
  endpoint: string;
  sortKeys: readonly S[];
  params?: P | undefined;
}

// URL이 소유한 목록 조건을 읽고 바꾼다. 목록을 조회하지 않으므로 suspend하지 않는다.
const useOffsetListQuery = <
  S extends string,
  P extends OffsetListParamSpec = Record<never, never>,
>({
  endpoint,
  sortKeys,
  params: paramSpec,
}: UseOffsetListQueryOptions<S, P>) => {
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
  const listKey = buildOffsetListKey(endpoint, queryState);

  // 조건을 transition으로 바꿔 새 목록을 기다리는 동안 이전 행을 유지한다.
  const [isPending, startTransition] = useTransition();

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

  // 조회 결과의 범위에 맞춰 page를 고칠 때 쓴다. 사용자의 이동이 아니므로 이력에 쌓지 않는다.
  const replacePage = useCallback(
    (nextPage: number) => {
      const href = createHref((nextParams) => {
        if (nextPage <= 1) nextParams.delete("page");
        else nextParams.set("page", String(nextPage));
      });
      window.history.replaceState(null, "", href);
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

  return {
    listKey,
    query: { page, q, sortState, params, isFiltered },
    isPending,
    setPage,
    replacePage,
    setSearch,
    toggleSort,
    setParam,
  };
};

export { useOffsetListQuery };
export type { UseOffsetListQueryOptions };
