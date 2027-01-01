import { unstable_serialize } from "swr/infinite";
import {
  buildProductListUrl,
  type ProductListScope,
} from "./build-product-list-url";
import { DEFAULT_QUERY } from "./product-list-query";
import type { PublicProductList } from "@/domain/product";

/**
 * 서버가 조회한, 조건이 없는 첫 목록으로 채운 SWR 캐시를 만든다. SWR은 페이지와
 * 목록을 따로 저장하며, 하나라도 비어 있으면 더보기나 포커스 때 첫 페이지를 다시 요청한다.
 */
const createProductListCache = (
  scope: ProductListScope,
  initialList: PublicProductList,
) => {
  const url = buildProductListUrl({ ...scope, query: DEFAULT_QUERY });
  return new Map<string, { data: unknown }>([
    [url, { data: initialList }],
    [unstable_serialize(() => url), { data: [initialList] }],
  ]);
};

export { createProductListCache };
