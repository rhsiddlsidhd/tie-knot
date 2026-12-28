import type { SubCategory } from "@/domain/product-category";

const resolveInitialSubCategory = (
  querySubCategory: string | string[] | undefined,
  subCategories: readonly SubCategory[],
): SubCategory | "all" => {
  if (typeof querySubCategory !== "string") return "all";

  const matchingSubCategory = subCategories.find(
    (subCategory) => subCategory === querySubCategory,
  );

  return matchingSubCategory ?? "all";
};

export { resolveInitialSubCategory };
