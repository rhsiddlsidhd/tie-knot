import {
  PRODUCT_PRICE_KEYS,
  PRODUCT_SORT_KEYS,
  type ProductPriceType,
  type ProductSortType,
} from "@/domain/product";
import { SEARCH_TERM_MAX_LENGTH } from "@/domain/search";

interface ProductListUrlQuery {
  q: string;
  sort: ProductSortType;
  price: ProductPriceType;
}

const DEFAULT_QUERY: ProductListUrlQuery = {
  q: "",
  sort: "RECOMMENDED",
  price: "ALL",
};

// API가 거절하는 값은 기본값으로 다룬다.
const parseQuery = (
  searchParams: Pick<URLSearchParams, "get">,
): ProductListUrlQuery => {
  const q = searchParams.get("q")?.trim() ?? "";
  const sort = searchParams.get("sort");
  const price = searchParams.get("price");

  return {
    q: q.length > SEARCH_TERM_MAX_LENGTH ? DEFAULT_QUERY.q : q,
    sort: PRODUCT_SORT_KEYS.find((key) => key === sort) ?? DEFAULT_QUERY.sort,
    price:
      PRODUCT_PRICE_KEYS.find((key) => key === price) ?? DEFAULT_QUERY.price,
  };
};

/** 기존 검색 조건에 목록 조건을 반영한다. 기본값은 주소에 쓰지 않는다. */
const buildHref = (
  pathname: string,
  search: string | URLSearchParams | undefined,
  query: Partial<ProductListUrlQuery>,
) => {
  const params = new URLSearchParams(search);
  for (const name of ["q", "sort", "price"] as const) {
    const value = query[name];
    if (value === undefined) continue;
    if (value === DEFAULT_QUERY[name]) params.delete(name);
    else params.set(name, value);
  }
  const nextSearch = params.toString();
  return nextSearch ? `${pathname}?${nextSearch}` : pathname;
};

/**
 * 다른 목록 주소로 옮길 때 검색어, 정렬, 가격대만 가져간다. 방금 바꾼 조건은 아직
 * 렌더링되지 않았을 수 있어 지금 주소를 읽는다. 이벤트 처리 함수에서만 부른다.
 */
const buildListHref = (href: string) => {
  const [pathname = "", search] = href.split("?");
  const query = parseQuery(new URLSearchParams(window.location.search));
  return buildHref(pathname, search, query);
};

export { DEFAULT_QUERY, buildHref, buildListHref, parseQuery };
export type { ProductListUrlQuery };
