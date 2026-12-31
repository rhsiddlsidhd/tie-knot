import { buildHref, type ProductListUrlQuery } from "./product-list-query";
import type { ProductCategory, SubCategory } from "@/domain/product-category";

interface ProductListScope {
  category?: ProductCategory | undefined;
  subCategory?: SubCategory | undefined;
}

const buildProductListUrl = ({
  category,
  subCategory,
  cursor,
  query,
}: ProductListScope & {
  cursor?: string | undefined;
  query: ProductListUrlQuery;
}) => {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (subCategory) params.set("subCategory", subCategory);
  if (cursor) params.set("cursor", cursor);
  return buildHref("/api/products", params, query);
};

export { buildProductListUrl };
export type { ProductListScope };
