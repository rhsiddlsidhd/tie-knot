import type { OffsetPage } from "./offset";
import type { ProductStatus } from "./product";

/**
 * 청첩장 템플릿이 실제로 렌더 분기를 구현한 기능 code 목록. 기능의 동작은 코드가
 * 소유하고(DB에서 가져올 수 없다), 이름·설명·가격·판매여부만 DB가 소유한다.
 *
 * 새 기능을 내려면 렌더 분기를 먼저 구현하고 여기에 code를 추가한 뒤 배포한다 —
 * 그래야 관리자가 등록 화면에서 고를 수 있다.
 *
 * 기능을 폐기할 때는 **DB 문서를 먼저 정리한 뒤** 이 목록에서 뺀다. 순서를 바꾸면
 * 그 기능은 수정도 삭제도 못 하는 행으로 남는다 — 수정은 PremiumFeatureSchema의
 * z.enum이 막고, 삭제는 참조 상품 가드가 막는다.
 */
const IMPLEMENTED_PREMIUM_FEATURE_CODES = ["GALLERY_LIGHTBOX"] as const;

type ImplementedPremiumFeatureCode =
  (typeof IMPLEMENTED_PREMIUM_FEATURE_CODES)[number];

interface PremiumFeature {
  _id: string;
  code: string;
  label: string;
  description: string;
  additionalPrice: number;
  isActive: boolean;
  createdAt: string;
}

const ADMIN_PREMIUM_FEATURE_SORT_KEYS = [
  "createdAt",
  "label",
  "additionalPrice",
] as const;
type AdminPremiumFeatureSortKey =
  (typeof ADMIN_PREMIUM_FEATURE_SORT_KEYS)[number];
type AdminPremiumFeatureListPage = OffsetPage<PremiumFeature>;

// 프리미엄 기능의 등록 가능 여부 — isActive를 목록 필터의 단일값으로 노출한다.
const PREMIUM_FEATURE_STATUSES = ["active", "inactive"] as const;
type PremiumFeatureStatus = (typeof PREMIUM_FEATURE_STATUSES)[number];
const PREMIUM_FEATURE_STATUS_LABELS = {
  active: "등록 가능",
  inactive: "등록 중단",
} as const satisfies Record<PremiumFeatureStatus, string>;
// 상태 배지 셀은 값의 문자열을 키로 찾으므로 isActive 불리언을 같은 라벨에 잇는다.
const PREMIUM_FEATURE_ACTIVE_LABELS = {
  true: PREMIUM_FEATURE_STATUS_LABELS.active,
  false: PREMIUM_FEATURE_STATUS_LABELS.inactive,
} as const satisfies Record<`${boolean}`, string>;

/**
 * 기능 하나를 어떤 상품에 붙일지 고르는 화면의 행. 상품 전체(ProductJson)를 내리지
 * 않는다 — 이 화면이 쓰는 건 식별·표시용 네 값과 현재 연결 여부뿐이다.
 */
interface FeatureProductBinding {
  _id: string;
  title: string;
  price: number;
  status: ProductStatus;
  attached: boolean;
}

const FEATURE_PRODUCT_BINDING_SORT_KEYS = [
  "createdAt",
  "title",
  "price",
] as const;
type FeatureProductBindingSortKey =
  (typeof FEATURE_PRODUCT_BINDING_SORT_KEYS)[number];
type FeatureProductBindingPage = OffsetPage<FeatureProductBinding>;

// 기능-상품 연결 목록의 연결 여부 필터 — attached(파생 필드)를 단일값으로 노출한다.
const FEATURE_PRODUCT_BINDING_STATUS_FILTERS = [
  "attached",
  "unattached",
] as const;
type FeatureProductBindingStatusFilter =
  (typeof FEATURE_PRODUCT_BINDING_STATUS_FILTERS)[number];
const FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS = {
  attached: "연결됨",
  unattached: "미연결",
} as const satisfies Record<FeatureProductBindingStatusFilter, string>;

export {
  IMPLEMENTED_PREMIUM_FEATURE_CODES,
  ADMIN_PREMIUM_FEATURE_SORT_KEYS,
  PREMIUM_FEATURE_ACTIVE_LABELS,
  PREMIUM_FEATURE_STATUSES,
  PREMIUM_FEATURE_STATUS_LABELS,
  FEATURE_PRODUCT_BINDING_SORT_KEYS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS,
  type FeatureProductBinding,
  type FeatureProductBindingPage,
  type FeatureProductBindingSortKey,
  type FeatureProductBindingStatusFilter,
  type ImplementedPremiumFeatureCode,
  type PremiumFeature,
  type AdminPremiumFeatureListPage,
  type AdminPremiumFeatureSortKey,
  type PremiumFeatureStatus,
};
