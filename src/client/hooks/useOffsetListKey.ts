"use client";

import { useSearchParams } from "next/navigation";

import {
  buildOffsetListKey,
  parseOffsetListQuery,
} from "@/lib/offset-list-query";

interface UseOffsetListKeyOptions<S extends string> {
  endpoint: string;
  sortKeys: readonly S[];
}

// 현재 URL이 가리키는 목록 SWR key만 계산한다. 조회하지 않으므로 suspend하지 않는다.
const useOffsetListKey = <S extends string>({
  endpoint,
  sortKeys,
}: UseOffsetListKeyOptions<S>) => {
  const searchParams = useSearchParams();
  return buildOffsetListKey(
    endpoint,
    parseOffsetListQuery(searchParams, { sortKeys }),
  );
};

export { useOffsetListKey };
export type { UseOffsetListKeyOptions };
