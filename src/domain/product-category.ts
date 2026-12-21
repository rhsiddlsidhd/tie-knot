// ---- 값이 원본 ----
const PRODUCT_CATEGORIES = [
  "mobile-invitation",
  "favor",
  "accessory",
  "guestbook",
  "ceremony",
] as const;

// 카테고리 값 자체는 항상 이 상수를 참조한다 — "invitation"이라는 이름만으론 실물
// 청첩장과 구분이 안 돼서 "mobile-invitation"으로 지었다(디지털 상품, 배송 불필요
// 판단의 기준이 되는 값이라 리터럴 재입력 대신 이 상수를 쓴다).
const MOBILE_INVITATION_CATEGORY =
  "mobile-invitation" satisfies ProductCategory;

const SUB_CATEGORY_MAP = {
  "mobile-invitation": ["wedding", "first-birthday"],
  favor: ["candle", "diffuser", "soap", "magnet", "handkerchief", "cookie"],
  accessory: ["ring-pillow", "welcome-board", "polaroid-frame", "hairpin"],
  guestbook: ["book", "stamp"],
  ceremony: [
    "candle-holder",
    "escort-card",
    "program-book",
    "aisle-runner",
    "flower-basket",
    "envelope-set",
    "vow-book",
  ],
} as const satisfies Record<ProductCategory, readonly string[]>;

const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  "mobile-invitation": "모바일초대장",
  favor: "답례품",
  accessory: "웨딩소품",
  guestbook: "방명록 굿즈",
  ceremony: "예식 용품",
};

const SUB_CATEGORY_LABELS: Record<SubCategory, string> = {
  wedding: "청첩장",
  "first-birthday": "돌잔치",
  candle: "캔들",
  diffuser: "디퓨저",
  soap: "비누",
  magnet: "마그넷",
  handkerchief: "손수건",
  "ring-pillow": "링필로우",
  "welcome-board": "웰컴보드",
  "polaroid-frame": "폴라로이드 액자",
  book: "방명록",
  stamp: "스탬프",
  "candle-holder": "캔들홀더",
  "escort-card": "에스코트 카드",
  "program-book": "예식 순서지",
  "aisle-runner": "아일 러너",
  cookie: "수제 쿠키 세트",
  hairpin: "진주 헤어핀 세트",
  "flower-basket": "화동 바구니",
  "envelope-set": "축의금 봉투 세트",
  "vow-book": "예식 문서 케이스 세트",
};

// ---- 타입은 파생 ----
type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
type SubCategory = (typeof SUB_CATEGORY_MAP)[ProductCategory][number];

interface AvailableSubCategory {
  category: ProductCategory;
  subCategory: SubCategory;
}

const CUSTOMER_INPUT_ROUTES: Partial<
  Record<ProductCategory, (orderId: string) => string>
> = {
  "mobile-invitation": (orderId: string) =>
    `/my-orders/${orderId}/mobile-invitation`,
};

// 모바일초대장만 배송이 필요 없는 유일한 카테고리다 — 이 판단을 쓰는 모든
// 레이어(클라이언트 폼/서비스 검증/DB conditional required)가 이 함수 하나로
// 수렴해야 카테고리 추가·rename 시 한 곳만 고치면 된다.
const categoryRequiresShipping = (
  category: ProductCategory | undefined,
): boolean => category !== MOBILE_INVITATION_CATEGORY;

const isProductCategory = (value: string): value is ProductCategory => {
  return Object.keys(PRODUCT_CATEGORY_LABELS).includes(value);
};

const isSubCategory = (value: string): value is SubCategory => {
  return Object.keys(SUB_CATEGORY_LABELS).includes(value);
};

// 기존 상품 값과 고정 키의 대응이다. URL이나 소속을 변경해도 이관 기준은 유지한다.
const LEGACY_CATEGORY_KEYS = {
  "mobile-invitation": "category:mobile-invitation",
  favor: "category:event-favor",
  accessory: "category:wedding-accessory",
  guestbook: "category:guestbook",
  ceremony: "category:ceremony-supply",
} as const satisfies Record<ProductCategory, `category:${string}`>;

type CategoryKey = (typeof LEGACY_CATEGORY_KEYS)[ProductCategory];

const SUB_CATEGORY_DEFINITIONS = {
  wedding: {
    key: "subcategory:wedding",
    parentKey: "category:mobile-invitation",
  },
  "first-birthday": {
    key: "subcategory:first-birthday",
    parentKey: "category:mobile-invitation",
  },
  candle: { key: "subcategory:candle", parentKey: "category:event-favor" },
  diffuser: { key: "subcategory:diffuser", parentKey: "category:event-favor" },
  soap: { key: "subcategory:soap", parentKey: "category:event-favor" },
  magnet: { key: "subcategory:magnet", parentKey: "category:event-favor" },
  handkerchief: {
    key: "subcategory:handkerchief",
    parentKey: "category:event-favor",
  },
  cookie: { key: "subcategory:cookie", parentKey: "category:event-favor" },
  "ring-pillow": {
    key: "subcategory:ring-pillow",
    parentKey: "category:wedding-accessory",
  },
  "welcome-board": {
    key: "subcategory:welcome-board",
    parentKey: "category:wedding-accessory",
  },
  "polaroid-frame": {
    key: "subcategory:polaroid-frame",
    parentKey: "category:wedding-accessory",
  },
  hairpin: {
    key: "subcategory:hairpin",
    parentKey: "category:wedding-accessory",
  },
  book: { key: "subcategory:book", parentKey: "category:guestbook" },
  stamp: { key: "subcategory:stamp", parentKey: "category:guestbook" },
  "candle-holder": {
    key: "subcategory:candle-holder",
    parentKey: "category:ceremony-supply",
  },
  "escort-card": {
    key: "subcategory:escort-card",
    parentKey: "category:ceremony-supply",
  },
  "program-book": {
    key: "subcategory:program-book",
    parentKey: "category:ceremony-supply",
  },
  "aisle-runner": {
    key: "subcategory:aisle-runner",
    parentKey: "category:ceremony-supply",
  },
  "flower-basket": {
    key: "subcategory:flower-basket",
    parentKey: "category:ceremony-supply",
  },
  "envelope-set": {
    key: "subcategory:envelope-set",
    parentKey: "category:ceremony-supply",
  },
  "vow-book": {
    key: "subcategory:vow-book",
    parentKey: "category:ceremony-supply",
  },
} as const satisfies Record<
  SubCategory,
  { key: `subcategory:${string}`; parentKey: CategoryKey }
>;

interface CategoryDefinition {
  key: string;
  slug: string;
  label: string;
  parentKey: string | null;
}

const listCategoryDefinitions = (): CategoryDefinition[] => [
  ...PRODUCT_CATEGORIES.map((slug) => ({
    key: LEGACY_CATEGORY_KEYS[slug],
    slug,
    label: PRODUCT_CATEGORY_LABELS[slug],
    parentKey: null,
  })),
  ...Object.entries(SUB_CATEGORY_DEFINITIONS).map(([slug, definition]) => ({
    ...definition,
    slug,
    label: SUB_CATEGORY_LABELS[slug as SubCategory],
  })),
];

const getCategoryOptions = (includeAll = false) => {
  const allOption = includeAll
    ? [{ value: "all" as const, label: "전체" }]
    : [];
  return [
    ...allOption,
    ...Object.entries(PRODUCT_CATEGORY_LABELS).map(([value, label]) => ({
      value: value as ProductCategory,
      label,
    })),
  ];
};

const getSubCategoryOptions = (
  category: ProductCategory,
  includeAll = false,
) => {
  const allOption = includeAll
    ? [{ value: "all" as const, label: "전체" }]
    : [];
  const options = SUB_CATEGORY_MAP[category].map((value) => ({
    value,
    label: SUB_CATEGORY_LABELS[value],
  }));
  return [...allOption, ...options];
};

const getAvailableSubCategories = (
  category: ProductCategory,
  products: readonly { category: string; subCategory: string }[],
): SubCategory[] => {
  const availableSubCategories = new Set(
    products
      .filter((product) => product.category === category)
      .map((product) => product.subCategory),
  );

  return SUB_CATEGORY_MAP[category].filter((subCategory) =>
    availableSubCategories.has(subCategory),
  );
};

// 라벨 역조회 최소 길이 — 1글자는 오탐이 지나치다(예: "비" 하나로 "비즈니스" 전체가 딸려옴).
const LABEL_MATCH_MIN_LENGTH = 2;

// 검색어가 라벨 또는 enum key에 부분일치하는 카테고리 key들을 돌려준다 (대소문자 무시).
const findProductCategoriesByTerm = (term: string): ProductCategory[] => {
  const normalized = term.trim().toLowerCase();
  if (normalized.length < LABEL_MATCH_MIN_LENGTH) return [];

  return (
    Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]
  )
    .filter(
      ([key, label]) =>
        label.toLowerCase().includes(normalized) ||
        key.toLowerCase().includes(normalized),
    )
    .map(([key]) => key);
};

// 검색어가 라벨 또는 enum key에 부분일치하는 서브카테고리 key들을 돌려준다 (대소문자 무시).
const findSubCategoriesByTerm = (term: string): SubCategory[] => {
  const normalized = term.trim().toLowerCase();
  if (normalized.length < LABEL_MATCH_MIN_LENGTH) return [];

  return (Object.entries(SUB_CATEGORY_LABELS) as [SubCategory, string][])
    .filter(
      ([key, label]) =>
        label.toLowerCase().includes(normalized) ||
        key.toLowerCase().includes(normalized),
    )
    .map(([key]) => key);
};

export {
  PRODUCT_CATEGORIES,
  MOBILE_INVITATION_CATEGORY,
  SUB_CATEGORY_MAP,
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
  CUSTOMER_INPUT_ROUTES,
  type ProductCategory,
  type SubCategory,
  type AvailableSubCategory,
  categoryRequiresShipping,
  isProductCategory,
  isSubCategory,
  type CategoryDefinition,
  LEGACY_CATEGORY_KEYS,
  SUB_CATEGORY_DEFINITIONS,
  listCategoryDefinitions,
  getCategoryOptions,
  getSubCategoryOptions,
  getAvailableSubCategories,
  findProductCategoriesByTerm,
  findSubCategoriesByTerm,
};
