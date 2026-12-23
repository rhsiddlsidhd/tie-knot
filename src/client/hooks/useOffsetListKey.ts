"use client";

import { useSearchParams } from "next/navigation";

import {
  buildOffsetListKey,
  parseOffsetListQuery,
  type OffsetListParamSpec,
} from "@/lib/offset-list-query";

interface UseOffsetListKeyOptions<
  S extends string,
  P extends OffsetListParamSpec,
> {
  endpoint: string;
  sortKeys: readonly S[];
  params?: P | undefined;
}

// 현재 URL이 가리키는 목록 SWR key만 계산한다. 조회하지 않으므로 suspend하지 않는다.
const useOffsetListKey = <
  S extends string,
  P extends OffsetListParamSpec = Record<never, never>,
>({
  endpoint,
  sortKeys,
  params,
}: UseOffsetListKeyOptions<S, P>) => {
  const searchParams = useSearchParams();
  return buildOffsetListKey(
    endpoint,
    parseOffsetListQuery<S, P>(searchParams, {
      sortKeys,
      ...(params === undefined ? {} : { params }),
    }),
  );
};

export { useOffsetListKey };
export type { UseOffsetListKeyOptions };
