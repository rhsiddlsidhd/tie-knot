import type { MobileInvitationTheme } from "./theme";
import type { ProductCategory, SubCategory } from "./product-category";
import type { ProductType } from "./product-type";
import type { CursorPage } from "./cursor";
import type { OffsetList } from "./offset";

// 0. 홈의 인기 상품(좋아요순)과 신상품(등록 최신순) 섹션에 보여줄 상품 수
const POPULAR_PRODUCTS_LIMIT = 7;
const NEW_PRODUCTS_LIMIT = 7;

const PRODUCT_STATUSES = ["active", "inactive", "soldOut", "deleted"] as const;

type ProductStatus = (typeof PRODUCT_STATUSES)[number];

// deleted는 삭제/복구 전용 흐름이 deletedAt과 함께 관리한다. 일반 상태 변경에서
// status만 deleted로 바꾸면 휴지통 조회 기준과 어긋나므로 선택 가능한 상태에서 제외한다.
const EDITABLE_PRODUCT_STATUSES = [
  "active",
  "inactive",
  "soldOut",
] as const satisfies readonly ProductStatus[];

type EditableProductStatus = (typeof EDITABLE_PRODUCT_STATUSES)[number];

const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  active: "판매중",
  inactive: "비활성",
  soldOut: "품절",
  deleted: "삭제됨",
};

const EDITABLE_PRODUCT_STATUS_OPTIONS: ReadonlyArray<
  Readonly<{ value: EditableProductStatus; label: string }>
> = EDITABLE_PRODUCT_STATUSES.map((value) => ({
  value,
  label: PRODUCT_STATUS_LABELS[value],
}));

const DISCOUNT_TYPE = {
  RATE: "rate",
  AMOUNT: "amount",
} as const;

const DISCOUNT_TYPES = [DISCOUNT_TYPE.RATE, DISCOUNT_TYPE.AMOUNT] as const;

type DiscountType = (typeof DISCOUNT_TYPES)[number];

interface Discount {
  discountType: DiscountType;
  value: number;
}

interface ProductJson {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  productType: ProductType;
  category: ProductCategory;
  subCategory: SubCategory;
  isFeatured: boolean;
  priority: number;
  likesCount: number;
  views: number;
  salesCount: number;
  discount: Discount;
  status: ProductStatus;
  images: string[];
  minQuantity: number;
  maxQuantity: number;
  // Review 컬렉션 aggregate 결과 캐시 — 리뷰 write마다 server/data/review.ts가 재계산해 갱신한다.
  ratingAverage: number;
  ratingCount: number;
  previewUrl?: string;
  theme?: MobileInvitationTheme;
  discountedPrice: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

type Product = ProductJson;

// 로그인한 사용자마다 다른 값이라 상품 조회 결과와 나눠 내린다.
interface ProductLike {
  isLiked: boolean;
}

const ADMIN_PRODUCT_SORT_KEYS = [
  "createdAt",
  "title",
  "price",
  "views",
  "likesCount",
  "salesCount",
  "priority",
] as const;

type AdminProductSortKey = (typeof ADMIN_PRODUCT_SORT_KEYS)[number];

const ADMIN_DELETED_PRODUCT_SORT_KEYS = [
  "deletedAt",
  "createdAt",
  "title",
  "price",
] as const;

type AdminDeletedProductSortKey =
  (typeof ADMIN_DELETED_PRODUCT_SORT_KEYS)[number];

/**
 * 관리자 상품 목록의 행. 표와 행 작업에 필요한 필드만 담는다 —
 * 좋아요는 개수(likesCount)로만 내리고 좋아요한 사용자 목록(likes)은 내리지 않는다.
 */
interface AdminProductListItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  views: number;
  likesCount: number;
  salesCount: number;
  priority: number;
  category: ProductCategory;
  subCategory: SubCategory;
  isFeatured: boolean;
  status: ProductStatus;
  createdAt: string;
  deletedAt: string | null;
}

type AdminProductList = OffsetList<AdminProductListItem>;

type PublicProductListPage = CursorPage<ProductJson>;

// 1. 필터 키 배열 정의 (UI 노출 순서 보장 및 타입 추출용)
const PRODUCT_SORT_KEYS = [
  "RECOMMENDED",
  "POPULAR",
  "LATEST",
  "PRICE_LOW",
  "PRICE_HIGH",
] as const;

const PRODUCT_PRICE_KEYS = [
  "ALL",
  "UNDER-10k",
  "10k-30k",
  "30k-50k",
  "OVER-50k",
] as const;

// 2. 각 키에 대응하는 라벨 정의 (Record 활용으로 누락 방지)
const PRODUCT_SORT_OPTIONS: Record<ProductSortType, string> = {
  RECOMMENDED: "추천순",
  POPULAR: "인기순",
  LATEST: "최신순",
  PRICE_LOW: "낮은 가격순",
  PRICE_HIGH: "높은 가격순",
};

const PRODUCT_PRICE_OPTIONS: Record<ProductPriceType, string> = {
  ALL: "모두",
  "UNDER-10k": "1만원 미만",
  "10k-30k": "1만원 이상 3만원 미만",
  "30k-50k": "3만원 이상 5만원 미만",
  "OVER-50k": "5만원 이상",
};

// min 이상, max 미만이다. 경계 금액은 항상 위 구간에 들어간다.
const PRODUCT_PRICE_RANGES: Record<
  ProductPriceType,
  { min?: number; max?: number }
> = {
  ALL: {},
  "UNDER-10k": { max: 10000 },
  "10k-30k": { min: 10000, max: 30000 },
  "30k-50k": { min: 30000, max: 50000 },
  "OVER-50k": { min: 50000 },
};

// 3. 타입은 배열로부터 파생
type ProductSortType = (typeof PRODUCT_SORT_KEYS)[number];
type ProductPriceType = (typeof PRODUCT_PRICE_KEYS)[number];

export {
  NEW_PRODUCTS_LIMIT,
  POPULAR_PRODUCTS_LIMIT,
  PRODUCT_STATUSES,
  EDITABLE_PRODUCT_STATUSES,
  EDITABLE_PRODUCT_STATUS_OPTIONS,
  DISCOUNT_TYPE,
  DISCOUNT_TYPES,
  PRODUCT_SORT_KEYS,
  PRODUCT_PRICE_KEYS,
  PRODUCT_SORT_OPTIONS,
  PRODUCT_PRICE_OPTIONS,
  PRODUCT_PRICE_RANGES,
  ADMIN_PRODUCT_SORT_KEYS,
  ADMIN_DELETED_PRODUCT_SORT_KEYS,
  type DiscountType,
  type Discount,
  type ProductStatus,
  type EditableProductStatus,
  type ProductJson,
  type Product,
  type ProductLike,
  type AdminProductList,
  type AdminProductSortKey,
  type AdminDeletedProductSortKey,
  type AdminProductListItem,
  type PublicProductListPage,
  type ProductSortType,
  type ProductPriceType,
};
