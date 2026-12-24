"use client";

import { useEffect } from "react";
import useSWR from "swr";

import type { ErrorPayload } from "@/domain/error";
import type { OffsetList } from "@/domain/offset";
import { fetcher } from "@/client/fetcher";

interface UseOffsetTableListOptions {
  listKey: string;
  /** URL이 요청한 페이지. 목록 범위를 넘으면 replacePage로 고친다. */
  page: number;
  replacePage: (page: number) => void;
}

// 목록을 조회한다. 첫 목록은 서버가 넘긴 SWR fallback으로 받고, 없으면 suspend한다.
const useOffsetTableList = <T>({
  listKey,
  page,
  replacePage,
}: UseOffsetTableListOptions) => {
  const { data: list, mutate } = useSWR<
    OffsetList<T>,
    ErrorPayload,
    string,
    { suspense: true }
  >(listKey, fetcher, { suspense: true });

  useEffect(() => {
    if (list.page !== page) return;

    const lastPage = Math.max(list.totalPages, 1);
    if (page > lastPage) replacePage(lastPage);
  }, [list, page, replacePage]);

  return { list, refresh: mutate };
};

export { useOffsetTableList };
export type { UseOffsetTableListOptions };
