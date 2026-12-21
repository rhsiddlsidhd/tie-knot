import "server-only";
import { Types } from "mongoose";
import { PRODUCT_TYPE } from "@/domain/product";
import type { CategoryDefinition } from "@/domain/product-category";
import {
  listCategoryDefinitions,
  isProductCategory,
  SUB_CATEGORY_MAP,
  LEGACY_CATEGORY_KEYS,
  SUB_CATEGORY_DEFINITIONS,
  categoryRequiresShipping,
} from "@/domain/product-category";
import { CategoryModel, type CategoryDocument } from "@/server/db/category";
import { ProductModel, type ProductDocument } from "@/server/db/product";
import { dbConnect } from "@/server/db/connect";

// 분류 동기화와 상품 이관은 배포 권한이 있는 운영자가 실행하는 스크립트에서만 호출한다.
const syncCategories = async (
  definitions: readonly CategoryDefinition[] = listCategoryDefinitions(),
) => {
  const keys = new Set<string>();
  for (const { key } of definitions) {
    if (keys.has(key)) throw new Error(`중복된 분류 키입니다. ${key}`);
    keys.add(key);
  }
  const { connection } = await dbConnect();
  await CategoryModel.init();
  return connection.transaction(async () => {
    const rootIdsByKey = new Map<string, CategoryDocument["_id"]>();
    for (const { key, slug, label, parentKey } of definitions) {
      if (parentKey !== null) continue;
      const root = await CategoryModel.findOneAndUpdate(
        { key },
        { $set: { slug, label, parentId: null } },
        { upsert: true, new: true },
      )
        .lean()
        .orFail();
      rootIdsByKey.set(key, root._id);
    }

    for (const { key, slug, label, parentKey } of definitions) {
      if (parentKey === null) continue;
      const parentId = rootIdsByKey.get(parentKey);
      if (!parentId) throw new Error(`대분류를 찾을 수 없습니다. ${parentKey}`);
      await CategoryModel.updateOne(
        { key },
        { $set: { slug, label, parentId } },
        { upsert: true },
      );
    }

    const orphaned = await CategoryModel.countDocuments({
      key: { $nin: [...keys] },
    });
    return { orphaned };
  });
};

const resolveProductClassification = (
  {
    category,
    subCategory,
    subCategoryId,
    productType,
  }: Pick<
    ProductDocument,
    "category" | "subCategory" | "subCategoryId" | "productType"
  >,
  categories: readonly Pick<CategoryDocument, "_id" | "key" | "parentId">[],
) => {
  if (subCategoryId != null && !(subCategoryId instanceof Types.ObjectId))
    return null;
  if (!isProductCategory(category)) return null;
  const allowed: readonly string[] = SUB_CATEGORY_MAP[category];
  if (!allowed.includes(subCategory)) return null;
  const rootKey = LEGACY_CATEGORY_KEYS[category];
  const childKey = SUB_CATEGORY_DEFINITIONS[subCategory].key;
  const root = categories.find((c) => c.parentId === null && c.key === rootKey);
  if (!root) return null;
  const child = categories.find(
    (c) => c.key === childKey && c.parentId?.equals(root._id),
  );
  if (!child || (subCategoryId != null && !child._id.equals(subCategoryId)))
    return null;
  const expectedType = categoryRequiresShipping(category)
    ? PRODUCT_TYPE.physical
    : PRODUCT_TYPE.mobileInvitation;
  if (productType != null && productType !== expectedType) return null;
  return { subCategoryId: child._id, productType: expectedType } as const;
};

interface MigrationProgress {
  processed: number;
  changed: number;
  failedProductId: string | null;
  unmapped: { productId: string; category: string; subCategory: string }[];
}

class ProductCategoryMigrationError extends Error {
  constructor(
    readonly partial: MigrationProgress,
    cause: unknown,
  ) {
    super("상품 분류 이관이 중단되었습니다.", { cause });
  }
}

const migrateProductCategories = async () => {
  const progress: MigrationProgress = {
    processed: 0,
    changed: 0,
    failedProductId: null,
    unmapped: [],
  };
  try {
    await dbConnect();
    const categories = await CategoryModel.find().select("key parentId").lean();
    const products = ProductModel.find()
      .select("category subCategory subCategoryId productType")
      .sort("_id")
      .lean()
      .cursor();
    for await (const product of products) {
      const { _id, category, subCategory, subCategoryId, productType } =
        product;
      const productId = _id.toString();
      progress.failedProductId = productId;
      const classification = resolveProductClassification(product, categories);
      let isMapped = classification !== null;
      if (classification && (subCategoryId == null || productType == null)) {
        // 읽은 뒤 편집된 상품은 덮어쓰지 않고 다음 실행에서 다시 확인한다.
        const { matchedCount, modifiedCount } = await ProductModel.updateOne(
          {
            _id,
            category,
            subCategory,
            subCategoryId: subCategoryId ?? null,
            productType: productType ?? null,
          },
          { $set: classification },
          { timestamps: false },
        );
        isMapped = matchedCount > 0;
        progress.changed += modifiedCount;
      }
      if (!isMapped)
        progress.unmapped.push({ productId, category, subCategory });
      progress.processed++;
      progress.failedProductId = null;
    }
    return { unmapped: progress.unmapped };
  } catch (cause) {
    throw new ProductCategoryMigrationError(progress, cause);
  }
};

export {
  syncCategories,
  resolveProductClassification,
  migrateProductCategories,
  ProductCategoryMigrationError,
};
