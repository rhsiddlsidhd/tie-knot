import type { SortDirection, SortState } from "./sort-cycle";

type OffsetListParamSpec = Record<string, readonly string[]>;

type OffsetListParams<P extends OffsetListParamSpec> = {
  [K in keyof P]: P[K][number] | null;
};

interface OffsetListQueryState<
  S extends string,
  P extends OffsetListParamSpec,
> {
  page: number;
  q: string;
  sortState: SortState<S>;
  defaultSortDirection?: SortDirection;
  params: OffsetListParams<P>;
  namesToRemove: readonly string[];
}

interface ParseOffsetListQueryOptions<
  S extends string,
  P extends OffsetListParamSpec,
> {
  sortKeys: readonly S[];
  params?: P;
}

type SearchParamsReader = Pick<URLSearchParams, "get" | "has">;

const getSortKeys = <S extends string>(
  columns: readonly { sort: S | null }[],
): S[] => columns.flatMap(({ sort }) => (sort === null ? [] : [sort]));

// 필터 선택지를 URL 허용값 사양으로 바꾼다.
const toParamSpec = (
  filters: readonly {
    param: string;
    options: readonly { value: string }[];
  }[] = [],
): OffsetListParamSpec =>
  Object.fromEntries(
    filters.map(({ param, options }) => [
      param,
      options.map(({ value }) => value),
    ]),
  );

const getPage = (value: string | null): number => {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
};

const getAllowedValue = <V extends string>(
  value: string | null,
  allowedValues: readonly V[],
): V | null => {
  const trimmedValue = value?.trim();
  return allowedValues.find((allowed) => allowed === trimmedValue) ?? null;
};

const parseOffsetListQuery = <
  S extends string,
  P extends OffsetListParamSpec = Record<never, never>,
>(
  searchParams: SearchParamsReader,
  { sortKeys, params: paramSpec }: ParseOffsetListQueryOptions<S, P>,
): OffsetListQueryState<S, P> => {
  const page = getPage(searchParams.get("page"));
  const q = searchParams.get("q")?.trim() ?? "";
  const rawSort = searchParams.get("sort");
  const sortKey = getAllowedValue(rawSort, sortKeys);
  const directionValue = searchParams.get("direction");
  const defaultSortDirection =
    (rawSort === null || rawSort === "") &&
    (directionValue === "asc" || directionValue === "desc")
      ? directionValue
      : undefined;
  const hasInvalidDirection =
    directionValue !== null &&
    directionValue !== "asc" &&
    directionValue !== "desc";
  const sortState: SortState<S> = sortKey
    ? {
        key: sortKey,
        direction: directionValue === "asc" ? "asc" : "desc",
      }
    : null;
  const paramEntries = Object.entries(paramSpec ?? {});
  const params = Object.fromEntries(
    paramEntries.map(([name, allowedValues]) => [
      name,
      getAllowedValue(searchParams.get(name), allowedValues),
    ]),
  ) as OffsetListParams<P>;
  const namesToRemove = [
    ...(searchParams.has("page") && page === 1 ? ["page"] : []),
    ...(sortKey
      ? hasInvalidDirection
        ? ["direction"]
        : []
      : defaultSortDirection
        ? ["sort"]
        : ["sort", "direction"]),
    ...Object.keys(params).filter((name) => params[name] === null),
  ].filter((name) => searchParams.has(name));

  return {
    page,
    q,
    sortState,
    ...(defaultSortDirection === undefined ? {} : { defaultSortDirection }),
    params,
    namesToRemove,
  };
};

const buildOffsetListSearchParams = <
  S extends string,
  P extends OffsetListParamSpec,
>(
  endpoint: string,
  state: OffsetListQueryState<S, P>,
): URLSearchParams => {
  const separator = endpoint.indexOf("?");
  const endpointParams = new URLSearchParams(
    separator === -1 ? "" : endpoint.slice(separator + 1),
  );
  const keyParams = new URLSearchParams();
  keyParams.set("page", String(state.page));
  if (state.q) keyParams.set("q", state.q);
  if (state.sortState) {
    keyParams.set("sort", state.sortState.key);
    keyParams.set("direction", state.sortState.direction);
  } else if (state.defaultSortDirection) {
    keyParams.set("direction", state.defaultSortDirection);
  }
  Object.entries(state.params).forEach(([name, value]) => {
    if (value !== null) keyParams.set(name, value);
  });

  endpointParams.forEach((value, name) => keyParams.set(name, value));
  return keyParams;
};

const buildOffsetListKey = <S extends string, P extends OffsetListParamSpec>(
  endpoint: string,
  state: OffsetListQueryState<S, P>,
): string => {
  const separator = endpoint.indexOf("?");
  const pathname = separator === -1 ? endpoint : endpoint.slice(0, separator);
  return `${pathname}?${buildOffsetListSearchParams(endpoint, state).toString()}`;
};

// 서버 페이지가 searchParams에서 클라이언트 훅과 같은 key와 조회 입력을 만든다.
// 같은 이름이 여러 번 오면 첫 값만 읽는다.
const resolveOffsetListRequest = <S extends string>(
  endpoint: string,
  searchParams: Readonly<Record<string, string | string[] | undefined>>,
  {
    columns,
    filters,
  }: {
    columns: readonly { sort: S | null }[];
    filters?: Parameters<typeof toParamSpec>[0];
  },
) => {
  const urlParams = new URLSearchParams();
  for (const [name, value] of Object.entries(searchParams)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (firstValue !== undefined) urlParams.set(name, firstValue);
  }
  const query = parseOffsetListQuery(urlParams, {
    sortKeys: getSortKeys(columns),
    params: toParamSpec(filters),
  });
  return {
    initialKey: buildOffsetListKey(endpoint, query),
    listSearchParams: buildOffsetListSearchParams(endpoint, query),
  };
};

export {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
  resolveOffsetListRequest,
  toParamSpec,
};
export type { OffsetListParams, OffsetListParamSpec };
