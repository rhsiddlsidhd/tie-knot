import "server-only";
import { cache } from "react";
import type { ProductDb, ProductDocument } from "@/server/db/product";
import type {
  EditableProductStatus,
  AdminProductListItem,
  ProductJson,
  ProductLike,
  ProductStatus,
  AdminProductList,
  ProductPriceType,
  ProductSortType,
  PublicProductListPage,
} from "@/domain/product";
import {
  ProductModel,
  MobileInvitationProductModel,
} from "@/server/db/product";
import type {
  CreateProductInput,
  ProductInput,
} from "@/domain/schemas/product";
import { dbConnect } from "@/server/db/connect";
import { calculatePrice } from "@/domain/price";
import {
  decodeCursor,
  encodeCursor,
  isValidPageLimit,
  DEFAULT_PAGE_SIZE,
} from "@/domain/cursor";
import { definedFields } from "@/lib/defined-fields";
import { escapeRegExp } from "@/lib/escape-reg-exp";
import { buildChosungPattern } from "@/lib/hangul";
import {
  findProductCategoriesByTerm,
  findSubCategoriesByTerm,
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  PRODUCT_CATEGORIES,
  SUB_CATEGORY_MAP,
} from "@/domain/product-category";
import {
  isProductTypeAllowed,
  PRODUCT_TYPE_COMBINATION_MESSAGE,
  type ProductType,
} from "@/domain/product-type";
import { AppError } from "@/domain/error";
import type {
  AvailableSubCategory,
  ProductCategory,
  SubCategory,
} from "@/domain/product-category";
import type { AdminProductListQuery } from "@/domain/schemas/admin-product-list";
import type { AdminDeletedProductListQuery } from "@/domain/schemas/admin-deleted-product-list";
import type { MobileInvitationTheme } from "@/domain/theme";
import {
  ADMIN_PRODUCT_SORT_KEYS,
  ADMIN_DELETED_PRODUCT_SORT_KEYS,
  DISCOUNT_TYPE,
  NEW_PRODUCTS_LIMIT,
  POPULAR_PRODUCTS_LIMIT,
  PRODUCT_PRICE_RANGES,
} from "@/domain/product";
import {
  getProductCardData,
  type ProductCardData,
} from "@/domain/get-product-card-data";
import type { Model, Types } from "mongoose";
import mongoose from "mongoose";
import { requireAdmin, requireAuth } from "./auth";
import { deleteProductAsset } from "@/server/integrations/cloudinary/delete-product-asset";
import { extractPublicId } from "@/server/integrations/cloudinary/extract-public-id";

type ProductUploadInput = ProductInput & {
  previewUrl?: string;
  currentPreviewUrl?: string;
};

type LeanProduct = ProductDb & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  previewUrl?: string;
  theme?: MobileInvitationTheme;
};

// previewUrl은 digital 상품 discriminator 전용 필드라 base ProductModel로
// 쓰면 strict 모드에 의해 조용히 버려진다 — 생성/수정 시 상품 종류별로 모델을 골라야 한다.
// Model<ProductDocument>로 통일해서 리턴한다 — discriminator Model과 base Model의 union을
// 그대로 리턴하면 오버로드 시그니처가 갈라져 findOneAndUpdate 호출이 막힌다.
const getWritableProductModel = (
  productType: ProductType,
): Model<ProductDocument> =>
  productType === "digital"
    ? (MobileInvitationProductModel as Model<ProductDocument>)
    : ProductModel;

// lean() 문서에는 스키마에 없는 옛 필드도 남아 있으므로 내보낼 필드를 직접 나열한다.
// 좋아요한 사용자 목록과 등록한 관리자의 식별자도 내보내지 않는다.
const transformProduct = (product: LeanProduct): ProductJson => ({
  id: product._id.toString(),
  title: product.title,
  description: product.description,
  thumbnail: product.thumbnail,
  price: product.price,
  productType: product.productType,
  category: product.category,
  subCategory: product.subCategory,
  isFeatured: product.isFeatured,
  priority: product.priority,
  likesCount: product.likes?.length ?? 0,
  views: product.views,
  salesCount: product.salesCount,
  discount: product.discount,
  status: product.status,
  images: product.images,
  minQuantity: product.minQuantity,
  maxQuantity: product.maxQuantity,
  ratingAverage: product.ratingAverage,
  ratingCount: product.ratingCount,
  ...definedFields({
    previewUrl: product.previewUrl,
    theme: product.theme,
  }),
  discountedPrice: calculatePrice(product.price, product.discount),
  createdAt: product.createdAt.toISOString(),
  updatedAt: product.updatedAt.toISOString(),
  deletedAt: product.deletedAt ? product.deletedAt.toISOString() : null,
});

interface ProductOrderTerms {
  minQuantity: number;
  maxQuantity: number;
  status: ProductStatus;
  productType: ProductType;
  category: ProductCategory;
  subCategory: SubCategory;
  originalPrice: number;
  discountedPrice: number;
}

// 주문 생성 전용 — 클라이언트가 보낸 수량 범위·가격·카테고리를 신뢰하지 않고
// order.service가 이 함수로 DB를 재조회한다.
const findProductOrderTerms = async (
  productId: string,
): Promise<ProductOrderTerms | null> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    return null;
  }

  const product = await ProductModel.findOne({
    _id: productId,
    deletedAt: null,
  })
    .select(
      "minQuantity maxQuantity status productType category subCategory price discount",
    )
    .lean();

  if (!product) return null;

  return {
    minQuantity: product.minQuantity,
    maxQuantity: product.maxQuantity,
    status: product.status,
    productType: product.productType,
    category: product.category,
    subCategory: product.subCategory,
    originalPrice: product.price,
    discountedPrice: calculatePrice(product.price, product.discount),
  };
};

// 상품 생성
const createProduct = async (
  data: CreateProductInput & { previewUrl?: string },
): Promise<void> => {
  const { userId } = await requireAdmin();
  await dbConnect();

  if (!isProductTypeAllowed(data.subCategory, data.productType)) {
    throw new AppError("VALIDATION", PRODUCT_TYPE_COMBINATION_MESSAGE);
  }

  const WritableProductModel = getWritableProductModel(data.productType);
  // 입력한 테마와 미리보기 주소는 모바일 청첩장에만 반영한다. 다른 디지털 상품에도
  // 스키마 기본 테마는 저장된다.
  const { theme, previewUrl, ...fields } = data;
  const isMobileInvitation =
    data.subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY;

  await new WritableProductModel({
    ...fields,
    ...(isMobileInvitation && theme !== undefined ? { theme } : {}),
    ...(isMobileInvitation && previewUrl !== undefined ? { previewUrl } : {}),
    authorId: userId,
    status: data.status || "active",
  })
    .save()
    .catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error ? err.message : "상품 등록에 실패했습니다.",
      );
    });
};

// cache()로 감싸 상세 page와 generateMetadata가 같은 상품을 두 번 조회하지 않게 한다.
const findProductDocument = cache(async (productId: string) => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    return null;
  }

  return ProductModel.findOne({ _id: productId, deletedAt: null }).lean();
});

// 단일 상품 조회
const findProduct = async (productId: string): Promise<ProductJson | null> => {
  const product = await findProductDocument(productId);
  return product ? transformProduct(product) : null;
};

// 상품 상세페이지 방문 시 조회수 증가 — findProduct에는 안 넣는다.
// payment.service.ts(결제 검증용 조회)와 (public)/page.tsx(고정 미리보기)도
// findProduct를 호출하는데 그 두 호출까지 조회수로 잡히면 안 되기 때문.
const incrementProductViews = async (productId: string): Promise<void> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }

  const updated = await ProductModel.findOneAndUpdate(
    { _id: productId, deletedAt: null },
    { $inc: { views: 1 } },
    { new: true, runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "조회수 갱신에 실패했습니다.",
    );
  });

  if (!updated) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
};

interface LeanAdminProductListItem {
  _id: Types.ObjectId;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  views: number;
  likes?: Types.ObjectId[];
  salesCount: number;
  priority: number;
  category: ProductCategory;
  subCategory: SubCategory;
  isFeatured: boolean;
  status: ProductStatus;
  createdAt: Date;
  deletedAt: Date | null;
}

const toAdminProductListItem = ({
  _id,
  likes,
  createdAt,
  deletedAt,
  ...rest
}: LeanAdminProductListItem): AdminProductListItem => ({
  id: _id.toString(),
  title: rest.title,
  description: rest.description,
  thumbnail: rest.thumbnail,
  price: rest.price,
  views: rest.views,
  likesCount: likes?.length ?? 0,
  salesCount: rest.salesCount,
  priority: rest.priority,
  category: rest.category,
  subCategory: rest.subCategory,
  isFeatured: rest.isFeatured,
  status: rest.status,
  createdAt: createdAt.toISOString(),
  deletedAt: deletedAt ? deletedAt.toISOString() : null,
});

interface AdminProductPageQuery {
  q: string | undefined;
  page: number;
  limit: number;
  sort: string;
  direction: "asc" | "desc";
}

// 상품 목록과 휴지통 목록이 공유하는 offset 조회. 검색어는 상품명 부분일치와
// 카테고리·하위 카테고리 라벨 역조회로 찾는다. 정렬 키 검사는 호출한 쪽이 한다.
const listAdminProductPage = async (
  filter: Record<string, unknown>,
  { q, page, limit, sort, direction }: AdminProductPageQuery,
): Promise<AdminProductList> => {
  if (!isValidPageLimit(limit) || !Number.isInteger(page) || page < 1) {
    throw new AppError("VALIDATION", "잘못된 페이지 크기입니다.");
  }
  if (direction !== "asc" && direction !== "desc") {
    throw new AppError("VALIDATION", "잘못된 정렬 방향입니다.");
  }

  await dbConnect();

  const term = q?.trim();
  if (term) {
    const or: Record<string, unknown>[] = [
      { title: { $regex: escapeRegExp(term), $options: "i" } },
    ];
    const categoryKeys = findProductCategoriesByTerm(term);
    if (categoryKeys.length > 0) {
      or.push({ category: { $in: categoryKeys } });
    }
    const subCategoryKeys = findSubCategoriesByTerm(term);
    if (subCategoryKeys.length > 0) {
      or.push({ subCategory: { $in: subCategoryKeys } });
    }
    filter.$or = or;
  }

  const sortDirection = direction === "asc" ? 1 : -1;

  const [products, total] = await Promise.all([
    ProductModel.find(filter)
      .select(
        "title description thumbnail price views likes salesCount priority category subCategory isFeatured status createdAt deletedAt",
      )
      .sort({ [sort]: sortDirection, _id: sortDirection })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<LeanAdminProductListItem[]>(),
    ProductModel.countDocuments(filter),
  ]).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 목록 조회에 실패했습니다.",
    );
  });

  return {
    items: products.map(toAdminProductListItem),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * 관리자 상품 목록 한 페이지. 휴지통으로 옮기지 않은 상품만 조회한다.
 * 공개 목록의 cursor 계약과 분리해 offset과 관리자 테이블 정렬 키를 사용한다.
 */
const listAdminProducts = async ({
  status,
  q,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  sort = "createdAt",
  direction = "desc",
}: AdminProductListQuery): Promise<AdminProductList> => {
  await requireAdmin();

  if (!ADMIN_PRODUCT_SORT_KEYS.includes(sort)) {
    throw new AppError("VALIDATION", "잘못된 정렬 기준입니다.");
  }

  return listAdminProductPage(
    { deletedAt: null, ...(status ? { status } : {}) },
    { q, page, limit, sort, direction },
  );
};

/** 휴지통 상품 목록 한 페이지. 휴지통으로 옮긴 상품만 최근 삭제순으로 조회한다. */
const listAdminDeletedProducts = async ({
  q,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  sort = "deletedAt",
  direction = "desc",
}: AdminDeletedProductListQuery): Promise<AdminProductList> => {
  await requireAdmin();

  if (!ADMIN_DELETED_PRODUCT_SORT_KEYS.includes(sort)) {
    throw new AppError("VALIDATION", "잘못된 정렬 기준입니다.");
  }

  return listAdminProductPage(
    { deletedAt: { $ne: null } },
    { q, page, limit, sort, direction },
  );
};

/** 관리자 상품 수정 화면용 단건 조회. 휴지통으로 옮긴 상품이나 없는 id면 null이다. */
const findAdminProduct = async (
  productId: string,
): Promise<ProductJson | null> => {
  await requireAdmin();
  return findProduct(productId);
};

const PUBLIC_PRODUCT_SORT_SPEC: Record<
  ProductSortType,
  Record<string, 1 | -1>
> = {
  RECOMMENDED: { isFeatured: -1, priority: -1, createdAt: -1, _id: -1 },
  POPULAR: { popularity: -1, createdAt: -1, _id: -1 },
  LATEST: { createdAt: -1, _id: -1 },
  PRICE_LOW: { discountedPrice: 1, createdAt: -1, _id: -1 },
  PRICE_HIGH: { discountedPrice: -1, createdAt: -1, _id: -1 },
};

// likesCount가 없는 이전 상품은 $lt 비교에 걸리지 않아 다음 페이지에서 빠진다.
const POPULARITY_EXPRESSION = { $ifNull: ["$likesCount", 0] };

// calculatePrice(domain/price.ts)와 같은 계산이다. 한쪽을 바꾸면 다른 쪽도 바꾼다.
const DISCOUNTED_PRICE_EXPRESSION = {
  $switch: {
    branches: [
      {
        case: { $lte: [{ $ifNull: ["$discount.value", 0] }, 0] },
        then: "$price",
      },
      {
        case: { $eq: ["$discount.discountType", DISCOUNT_TYPE.RATE] },
        then: {
          $floor: {
            $round: [
              { $multiply: ["$price", { $subtract: [1, "$discount.value"] }] },
              6,
            ],
          },
        },
      },
      {
        case: { $eq: ["$discount.discountType", DISCOUNT_TYPE.AMOUNT] },
        then: { $max: [0, { $subtract: ["$price", "$discount.value"] }] },
      },
    ],
    default: "$price",
  },
};

// 정렬과 필터에만 쓰는 값이라 응답에는 넣지 않는다(transformProduct가 거른다).
interface ComputedProductFields {
  popularity?: number;
  discountedPrice?: number;
}

interface DecodedPublicProductCursor {
  createdAt: Date;
  id: string;
  secondary?: number;
  tertiary?: number;
}

// 정렬 키를 앞에서부터 비교하도록 $or로 펼친다. 마지막 두 키는 모든 정렬이
// (createdAt, _id) 내림차순으로 같다. 추천순은 secondary=isFeatured(0|1),
// tertiary=priority를, 인기순과 가격순은 secondary에 각각 좋아요 수와 할인가를 담는다.
const buildPublicProductCursorOr = (
  sort: ProductSortType,
  { createdAt, id, secondary, tertiary }: DecodedPublicProductCursor,
): Record<string, unknown>[] => {
  const buildTail = (equalKeys: Record<string, unknown>) => [
    { ...equalKeys, createdAt: { $lt: createdAt } },
    {
      ...equalKeys,
      createdAt,
      _id: { $lt: new mongoose.Types.ObjectId(id) },
    },
  ];

  if (sort === "LATEST") return buildTail({});

  if (secondary === undefined) {
    throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
  }

  if (sort === "RECOMMENDED") {
    if (tertiary === undefined) {
      throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
    }
    const isFeatured = secondary === 1;
    return [
      { isFeatured: { $lt: isFeatured } },
      { isFeatured, priority: { $lt: tertiary } },
      ...buildTail({ isFeatured, priority: tertiary }),
    ];
  }

  if (sort === "POPULAR") {
    return [
      { popularity: { $lt: secondary } },
      ...buildTail({ popularity: secondary }),
    ];
  }

  return [
    {
      discountedPrice:
        sort === "PRICE_LOW" ? { $gt: secondary } : { $lt: secondary },
    },
    ...buildTail({ discountedPrice: secondary }),
  ];
};

const resolvePublicProductCursorKeys = (
  sort: ProductSortType,
  product: LeanProduct & ComputedProductFields,
): Pick<DecodedPublicProductCursor, "secondary" | "tertiary"> => {
  switch (sort) {
    case "RECOMMENDED":
      return {
        secondary: product.isFeatured ? 1 : 0,
        tertiary: product.priority,
      };
    case "POPULAR":
      return definedFields({ secondary: product.popularity });
    case "PRICE_LOW":
    case "PRICE_HIGH":
      return definedFields({ secondary: product.discountedPrice });
    case "LATEST":
      return {};
  }
};

interface PublicProductListQuery {
  category?: string;
  subCategory?: string;
  theme?: MobileInvitationTheme;
  q?: string;
  sort?: ProductSortType;
  price?: ProductPriceType;
  cursor?: string;
  limit?: number;
}

// 공개 상품 목록 한 페이지 — 관리자용 listAdminProducts와 달리 판매 가능한
// active 상품만 노출하고 cursor로 페이징한다. limit+1 조회로 다음 페이지 존재
// 여부를 판정하는 계약은 admin/review와 동일하다.
const listPublicProducts = async ({
  category,
  subCategory,
  theme,
  q,
  sort = "RECOMMENDED",
  price = "ALL",
  cursor,
  limit = DEFAULT_PAGE_SIZE,
}: PublicProductListQuery): Promise<PublicProductListPage> => {
  await dbConnect();

  if (!isValidPageLimit(limit)) {
    throw new AppError("VALIDATION", "잘못된 페이지 크기입니다.");
  }

  const filter: Record<string, unknown> = { deletedAt: null, status: "active" };
  if (category) filter.category = category;
  if (subCategory) filter.subCategory = subCategory;
  if (theme) filter.theme = theme;

  const term = q?.trim();
  if (term) {
    filter.title = { $regex: buildChosungPattern(term), $options: "i" };
  }

  // 계산한 값으로 정렬하면 인덱스를 쓰지 못하므로 필요한 조회에만 계산 단계를 넣는다.
  const computedFields = {
    ...(sort === "POPULAR" ? { popularity: POPULARITY_EXPRESSION } : {}),
    ...(price !== "ALL" || sort === "PRICE_LOW" || sort === "PRICE_HIGH"
      ? { discountedPrice: DISCOUNTED_PRICE_EXPRESSION }
      : {}),
  };

  const pageFilter: Record<string, unknown> = {};
  if (price !== "ALL") {
    const { min, max } = PRODUCT_PRICE_RANGES[price];
    pageFilter.discountedPrice = definedFields({ $gte: min, $lt: max });
  }
  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (!decoded) {
      throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
    }
    pageFilter.$or = buildPublicProductCursorOr(sort, decoded);
  }

  const found = await ProductModel.aggregate<
    LeanProduct & ComputedProductFields
  >([
    ...(Object.keys(computedFields).length > 0
      ? [
          { $match: filter },
          { $addFields: computedFields },
          { $match: pageFilter },
        ]
      : [{ $match: { ...filter, ...pageFilter } }]),
    { $sort: PUBLIC_PRODUCT_SORT_SPEC[sort] },
    { $limit: limit + 1 },
  ]).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "공개 상품 조회에 실패했습니다.",
    );
  });

  const hasMore = found.length > limit;
  const products = hasMore ? found.slice(0, limit) : found;
  const lastProduct = products.at(-1);

  return {
    items: products.map(transformProduct),
    nextCursor:
      hasMore && lastProduct
        ? encodeCursor({
            createdAt: lastProduct.createdAt,
            id: lastProduct._id.toString(),
            ...resolvePublicProductCursorKeys(sort, lastProduct),
          })
        : null,
  };
};

// 공개 상품이 하나 이상 있는 유효 pair만 코드 taxonomy 순서로 반환한다.
// cache()로 감싸 같은 렌더 패스 안 반복 호출(layout의 헤더 nav + 홈의 카테고리
// 둘러보기)이 같은 aggregate를 두 번 치지 않게 한다.
const listAvailableSubCategories = cache(
  async (category?: ProductCategory): Promise<AvailableSubCategory[]> => {
    await dbConnect();

    const match: Record<string, unknown> = {
      deletedAt: null,
      status: "active",
    };
    if (category) match.category = category;

    const pairs = await ProductModel.aggregate<{
      _id: { category: string; subCategory: string };
    }>([
      { $match: match },
      {
        $group: { _id: { category: "$category", subCategory: "$subCategory" } },
      },
    ]).catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error
          ? err.message
          : "사용 가능한 서브카테고리 조회에 실패했습니다.",
      );
    });

    const availablePairs = new Set(
      pairs.map(({ _id }) => `${_id.category}:${_id.subCategory}`),
    );
    const categories: readonly ProductCategory[] = category
      ? [category]
      : PRODUCT_CATEGORIES;

    return categories.flatMap((currentCategory) =>
      SUB_CATEGORY_MAP[currentCategory]
        .filter((subCategory) =>
          availablePairs.has(`${currentCategory}:${subCategory}`),
        )
        .map((subCategory) => ({ category: currentCategory, subCategory })),
    );
  },
);

// 상품 검색 — title 부분일치(대소문자 무시) OR 카테고리/서브카테고리 라벨 부분일치(역조회 후 $in).
// q가 없거나 공백뿐이면 DB를 치지 않고 즉시 빈 배열을 리턴한다 — 빈 $or는 MongoDB가 reject한다.
const searchProducts = async (q?: string): Promise<ProductJson[]> => {
  const term = q?.trim();

  if (!term) return [];

  const or: Record<string, unknown>[] = [
    { title: { $regex: escapeRegExp(term), $options: "i" } },
  ];

  const categoryKeys = findProductCategoriesByTerm(term);
  if (categoryKeys.length > 0) {
    or.push({ category: { $in: categoryKeys } });
  }

  const subCategoryKeys = findSubCategoriesByTerm(term);
  if (subCategoryKeys.length > 0) {
    or.push({ subCategory: { $in: subCategoryKeys } });
  }

  await dbConnect();

  const products = await ProductModel.find({
    deletedAt: null,
    status: "active",
    $or: or,
  })
    .sort({ isFeatured: -1, priority: -1, createdAt: -1 })
    .lean();

  return products.map(transformProduct);
};

type LeanProductCard = Pick<
  ProductDb,
  | "title"
  | "thumbnail"
  | "category"
  | "subCategory"
  | "isFeatured"
  | "price"
  | "discount"
  | "likesCount"
> & { _id: Types.ObjectId };

// Home 상품 섹션 공용 조회. 홈은 모든 방문자가 같은 HTML을 받으므로(ISR) 사용자별 값을
// 받지 않고, 카드에 필요한 값만 내보낸다.
const listHomeProductCards = async (
  filter: Record<string, unknown>,
  sort: Record<string, -1>,
  limit: number,
): Promise<ProductCardData[]> => {
  await dbConnect();

  // MongoDB는 limit(0)을 "제한 없음"으로 다루므로 1 이상으로 맞춘다.
  const take = Math.min(Math.max(Math.trunc(limit), 1), 50);

  const products = await ProductModel.find({
    ...filter,
    deletedAt: null,
    status: "active",
  })
    .select(
      "title thumbnail category subCategory isFeatured price discount likesCount",
    )
    .sort(sort)
    .limit(take)
    .lean<LeanProductCard[]>()
    .catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error ? err.message : "홈 상품 조회에 실패했습니다.",
      );
    });

  return products.map(({ _id, ...product }) =>
    getProductCardData({ ...product, id: _id.toString() }),
  );
};

// 좋아요가 1개 이상인 상품을 좋아요 많은 순으로 조회한다. likesCount는 좋아요 토글이
// likes 배열과 함께 갱신하는 카운터라(toggleProductLike) 바로 정렬할 수 있다.
const listPopularProducts = (
  limit: number = POPULAR_PRODUCTS_LIMIT,
): Promise<ProductCardData[]> =>
  listHomeProductCards(
    { likesCount: { $gt: 0 } },
    {
      likesCount: -1,
      isFeatured: -1,
      priority: -1,
      createdAt: -1,
      _id: -1,
    },
    limit,
  );

// 최근에 등록한 상품부터 조회한다.
const listNewProducts = (
  limit: number = NEW_PRODUCTS_LIMIT,
): Promise<ProductCardData[]> =>
  listHomeProductCards({}, { createdAt: -1, _id: -1 }, limit);

const updateProductDocument = async (
  productId: string,
  data: Partial<Omit<ProductInput, "thumbnail" | "images">> & {
    thumbnail?: string;
    images?: string[];
    previewUrl?: string;
  },
): Promise<ProductJson> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }

  let WritableProductModel: Model<ProductDocument> = ProductModel;
  if (data.category) {
    const stored = await ProductModel.findOne({
      _id: productId,
      deletedAt: null,
    })
      .select("productType")
      .lean();
    if (!stored) {
      throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
    }
    // 저장된 종류는 바뀌지 않으므로 새 서브카테고리가 그 종류를 허용해야 한다.
    if (
      data.subCategory &&
      !isProductTypeAllowed(data.subCategory, stored.productType)
    ) {
      throw new AppError("VALIDATION", PRODUCT_TYPE_COMBINATION_MESSAGE);
    }
    WritableProductModel = getWritableProductModel(stored.productType);
  }

  const updatedProduct = await WritableProductModel.findOneAndUpdate(
    { _id: productId, deletedAt: null },
    data,
    { new: true, lean: true, runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 수정에 실패했습니다.",
    );
  });

  if (!updatedProduct) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
  return transformProduct(updatedProduct);
};

// 상품 삭제
const deleteProduct = async (productId: string): Promise<void> => {
  await requireAdmin();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }

  const deletedProduct = await ProductModel.findOneAndUpdate(
    { _id: productId, deletedAt: null },
    { status: "deleted", deletedAt: new Date() },
    { new: true, runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 삭제에 실패했습니다.",
    );
  });

  if (!deletedProduct) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }
};

// 상품 복구(휴지통 → 복원) — 항상 status를 "active"로 되돌린다. 삭제 전 상태
// (inactive/soldOut)는 보존하지 않는다 — 삭제와 복구를 대칭적인 명시 상태 전이로
// 고정해 "복구했더니 무슨 상태인지" 추측할 필요가 없게 한다(관계 정의 참고).
const restoreProduct = async (productId: string): Promise<void> => {
  await requireAdmin();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "삭제된 상품을 찾을 수 없습니다.");
  }

  const restoredProduct = await ProductModel.findOneAndUpdate(
    { _id: productId, deletedAt: { $ne: null } },
    { status: "active", deletedAt: null },
    { new: true, runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 복구에 실패했습니다.",
    );
  });

  if (!restoredProduct) {
    throw new AppError("NOT_FOUND", "삭제된 상품을 찾을 수 없습니다.");
  }
};

// 상품 영구 삭제(휴지통 전용) — 소프트 삭제(deletedAt 존재)된 상품만 대상이다.
// 복구 가능한 활성 상품의 이미지를 실수로 지우면 안 되므로, 소프트 삭제 시점이
// 아니라 이 시점에 Cloudinary 이미지 정리를 건다(#135, #136 관계 정의 참고).
// Cloudinary 정리가 실패하면 DB 문서를 지우지 않는다 — 고아 에셋보다 고아 문서(다시
// 삭제를 시도할 수 있음)가 낫다.
const forceDeleteProduct = async (productId: string): Promise<void> => {
  await requireAdmin();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "삭제된 상품을 찾을 수 없습니다.");
  }

  const product = await ProductModel.findOne({
    _id: productId,
    deletedAt: { $ne: null },
  })
    .select("thumbnail images")
    .lean();

  if (!product) {
    throw new AppError("NOT_FOUND", "삭제된 상품을 찾을 수 없습니다.");
  }

  const publicIds = [
    ...new Set(
      [product.thumbnail, ...product.images]
        .map((url) => extractPublicId(url))
        .filter((id): id is string => !!id),
    ),
  ];

  await Promise.all(publicIds.map((id) => deleteProductAsset(id)));

  const { deletedCount } = await ProductModel.deleteOne({
    _id: productId,
    deletedAt: { $ne: null },
  }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 영구 삭제에 실패했습니다.",
    );
  });

  if (deletedCount !== 1) {
    throw new AppError("NOT_FOUND", "삭제된 상품을 찾을 수 없습니다.");
  }
};

// 로그인한 사용자가 상품에 좋아요를 눌렀는지 조회한다.
const getProductLike = async (productId: string): Promise<ProductLike> => {
  const { userId } = await requireAuth();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }

  const product = await ProductModel.findOne({
    _id: productId,
    deletedAt: null,
  }).select("likes");

  if (!product) {
    throw new AppError("NOT_FOUND", "상품을 찾을 수 없습니다.");
  }

  return { isLiked: product.likes.some((id) => id.equals(userId)) };
};

// 상품 좋아요 토글
const toggleProductLike = async (productId: string): Promise<void> => {
  const { userId } = await requireAuth();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError(
      "NOT_FOUND",
      "상품을 찾을 수 없거나 좋아요 업데이트에 실패했습니다.",
    );
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);

  const product = await ProductModel.findOne({
    _id: productId,
    deletedAt: null,
  }).select("likes");

  if (!product) {
    throw new AppError(
      "NOT_FOUND",
      "상품을 찾을 수 없거나 좋아요 업데이트에 실패했습니다.",
    );
  }

  const hasLiked = product.likes.some((id) => id.equals(userObjectId));

  // 배열 변경과 카운터 증감을 한 update에서 원자적으로 묶는다. 필터에 멤버십
  // 조건(likes: userObjectId 있음/없음)을 넣어 findOne 이후 동시 요청으로 멤버십이
  // 바뀌었으면 이 update가 아무 문서도 매칭하지 않게 한다 — updated는 null이 되고
  // 아래에서 기존 "잘못된 id·존재하지 않는 상품" 케이스와 동일하게 NOT_FOUND로 거절한다.
  const updated = await ProductModel.findOneAndUpdate(
    hasLiked
      ? { _id: productId, deletedAt: null, likes: userObjectId }
      : { _id: productId, deletedAt: null, likes: { $ne: userObjectId } },
    hasLiked
      ? { $pull: { likes: userObjectId }, $inc: { likesCount: -1 } }
      : { $push: { likes: userObjectId }, $inc: { likesCount: 1 } },
    { new: true, runValidators: true },
  ).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "좋아요 갱신에 실패했습니다.",
    );
  });

  if (!updated) {
    throw new AppError(
      "NOT_FOUND",
      "상품을 찾을 수 없거나 좋아요 업데이트에 실패했습니다.",
    );
  }
};

const updateProduct = async (
  productId: string,
  data: ProductUploadInput,
): Promise<ProductJson> => {
  await requireAdmin();
  const {
    currentPreviewUrl,
    previewUrl = currentPreviewUrl,
    theme,
    ...fields
  } = data;
  // 모바일 청첩장이 아니면 테마와 미리보기 주소를 바꾸지 않는다.
  const isMobileInvitation =
    data.subCategory === MOBILE_WEDDING_INVITATION_SUB_CATEGORY;
  return updateProductDocument(productId, {
    ...fields,
    ...(isMobileInvitation && theme !== undefined ? { theme } : {}),
    ...(isMobileInvitation && previewUrl !== undefined ? { previewUrl } : {}),
  });
};

const updateProductStatus = async (
  productId: string,
  status: EditableProductStatus,
): Promise<ProductJson> => {
  await requireAdmin();
  return updateProductDocument(productId, { status });
};

export {
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
  restoreProduct,
  forceDeleteProduct,
  getProductLike,
  toggleProductLike,
  incrementProductViews,
  findProduct,
  findProductOrderTerms,
  findAdminProduct,
  listPublicProducts,
  listPopularProducts,
  listNewProducts,
  searchProducts,
  listAvailableSubCategories,
  listAdminProducts,
  listAdminDeletedProducts,
};
