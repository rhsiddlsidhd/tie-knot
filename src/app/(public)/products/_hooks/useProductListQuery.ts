"use client";

import { useSearchParams } from "next/navigation";
import {
  DEFAULT_QUERY,
  buildHref,
  parseQuery,
  type ProductListUrlQuery,
} from "../_utils/product-list-query";

const setQuery = (nextQuery: Partial<ProductListUrlQuery>) => {
  // 검색은 입력이 멈춘 뒤 실행되므로 렌더링 때의 값이 아니라 지금 주소를 고친다.
  const { pathname, search } = window.location;
  window.history.replaceState(null, "", buildHref(pathname, search, nextQuery));
};

const resetQuery = () => setQuery(DEFAULT_QUERY);

/**
 * 상품 목록의 검색어, 정렬, 가격대를 주소에서 읽고 바꾼다.
 * isSearchable이 false면 주소의 검색어를 무시한다.
 */
const useProductListQuery = ({ isSearchable = true } = {}) => {
  const urlQuery = parseQuery(useSearchParams());
  const query = isSearchable ? urlQuery : { ...urlQuery, q: DEFAULT_QUERY.q };
  const { q, price } = query;

  return {
    query,
    // 정렬은 결과 수를 바꾸지 않아 필터로 보지 않는다.
    isFiltered: q !== DEFAULT_QUERY.q || price !== DEFAULT_QUERY.price,
    setQuery,
    resetQuery,
  };
};

export { useProductListQuery };
