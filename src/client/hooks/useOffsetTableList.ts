"use client";

import { useEffect } from "react";
import useSWR, { useSWRConfig } from "swr";

import type { ErrorPayload } from "@/domain/error";
import type { OffsetList } from "@/domain/offset";
import { fetcher } from "@/client/fetcher";

interface UseOffsetTableListOptions {
  listKey: string;
  /** URL이 요청한 페이지. 목록 범위를 넘으면 replacePage로 고친다. */
  page: number;
  replacePage: (page: number) => void;
}

// 목록을 조회한다. 첫 목록은 서버가 넘긴 SWR fallback으로 받고, 보여줄 목록이 없으면 suspend한다.
// 조건이 바뀌면 새 목록이 올 때까지 이전 목록을 돌려주고 isPending으로 알린다.
const useOffsetTableList = <T>({
  listKey,
  page,
  replacePage,
}: UseOffsetTableListOptions) => {
  const { cache, fallback } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR<
    OffsetList<T>,
    ErrorPayload,
    string,
    { suspense: true; keepPreviousData: true }
  >(listKey, fetcher, { suspense: true, keepPreviousData: true });
  // SWR은 읽은 필드가 바뀔 때만 다시 그린다. 둘 다 읽지 않으면 조회가 실패해도 이전 행이 남고,
  // isLoading을 읽지 않으면 새 목록이 이전 목록과 같을 때 대기 상태가 풀리지 않는다.
  void error;
  void isLoading;

  // isLoading은 서버가 준 목록을 처음 재조회할 때도 켜지므로, 현재 조건의 목록이 있는지로 대기를 정한다.
  const currentList: OffsetList<T> | undefined =
    cache.get(listKey)?.data ?? fallback[listKey];
  const lastPage = currentList && Math.max(currentList.totalPages, 1);
  const isOutOfRange =
    lastPage !== undefined && currentList?.page === page && page > lastPage;

  useEffect(() => {
    if (isOutOfRange) replacePage(lastPage);
  }, [isOutOfRange, lastPage, replacePage]);

  return {
    list: currentList ?? data,
    isPending: currentList === undefined || isOutOfRange,
    refresh: mutate,
  };
};

export { useOffsetTableList };
export type { UseOffsetTableListOptions };
