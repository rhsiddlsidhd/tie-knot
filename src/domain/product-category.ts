// 카테고리, 서브카테고리, 표시 이름의 유일한 원본이다. 메뉴, 상품 필터, 관리자 폼의
// 표시 순서는 이 객체의 키 순서로 정해진다.
const PRODUCT_CATEGORY_TREE = {
  invitation: {
    label: "초대장",
    subCategories: {
      "mobile-wedding-invitation": "모바일 청첩장",
    },
  },
  favor: {
    label: "답례품",
    subCategories: {
      candle: "캔들",
      diffuser: "디퓨저",
      soap: "비누",
      magnet: "마그넷",
      handkerchief: "손수건",
      cookie: "쿠키",
    },
  },
  accessory: {
    label: "웨딩소품",
    subCategories: {
      "ring-pillow": "링필로우",
      "welcome-board": "웰컴보드",
      "polaroid-frame": "폴라로이드 액자",
      hairpin: "헤어핀",
    },
  },
  guestbook: {
    label: "방명록 굿즈",
    subCategories: {
      "paper-guestbook": "종이 방명록",
      stamp: "스탬프",
    },
  },
  ceremony: {
    label: "예식 용품",
    subCategories: {
      "candle-holder": "캔들홀더",
      "escort-card": "에스코트 카드",
      "program-book": "예식 순서지",
      "aisle-runner": "아일 러너",
      "flower-basket": "화동 바구니",
      "reception-supplies": "접수대 용품",
      "document-case": "예식 문서 케이스",
    },
  },
} as const satisfies Record<
  string,
  { label: string; subCategories: Record<string, string> }
>;

// ---- 타입과 상수는 트리에서 파생 ----
type ProductCategory = keyof typeof PRODUCT_CATEGORY_TREE;
type SubCategoryOf<C extends ProductCategory> =
  keyof (typeof PRODUCT_CATEGORY_TREE)[C]["subCategories"];
type SubCategory = {
  [C in ProductCategory]: SubCategoryOf<C>;
}[ProductCategory];

// Object.keys·fromEntries는 키를 string으로 넓히므로 파생하는 곳에서만 타입을 되돌린다.
const PRODUCT_CATEGORIES = Object.keys(PRODUCT_CATEGORY_TREE) as [
  ProductCategory,
  ...ProductCategory[],
];

// 카테고리 값 자체는 항상 이 상수를 참조한다. 상품 등록 폼의 초기 카테고리라
// 리터럴을 다시 입력하지 않는다.
const INVITATION_CATEGORY = "invitation" satisfies ProductCategory;

// 초대장 입력과 발행, 상품 상세의 테마 미리보기는 이 서브카테고리에만 적용한다.
const MOBILE_WEDDING_INVITATION_SUB_CATEGORY =
  "mobile-wedding-invitation" satisfies SubCategory;

const SUB_CATEGORY_MAP = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category) => [
    category,
    Object.keys(PRODUCT_CATEGORY_TREE[category].subCategories),
  ]),
) as unknown as {
  readonly [C in ProductCategory]: readonly SubCategoryOf<C>[];
};

const PRODUCT_CATEGORY_LABELS = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category) => [
    category,
    PRODUCT_CATEGORY_TREE[category].label,
  ]),
) as Record<ProductCategory, string>;

const SUB_CATEGORY_LABELS = Object.fromEntries(
  PRODUCT_CATEGORIES.flatMap((category) =>
    Object.entries<string>(PRODUCT_CATEGORY_TREE[category].subCategories),
  ),
) as Record<SubCategory, string>;

interface AvailableSubCategory {
  category: ProductCategory;
  subCategory: SubCategory;
}

const isProductCategory = (value: string): value is ProductCategory => {
  return Object.keys(PRODUCT_CATEGORY_LABELS).includes(value);
};

const isSubCategory = (value: string): value is SubCategory => {
  return Object.keys(SUB_CATEGORY_LABELS).includes(value);
};

// 서브카테고리가 그 카테고리에 속하는지까지 확인한다.
const isSubCategoryOf = (
  category: ProductCategory,
  value: string,
): value is SubCategory =>
  (SUB_CATEGORY_MAP[category] as readonly string[]).includes(value);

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
  PRODUCT_CATEGORY_TREE,
  PRODUCT_CATEGORIES,
  INVITATION_CATEGORY,
  MOBILE_WEDDING_INVITATION_SUB_CATEGORY,
  SUB_CATEGORY_MAP,
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
  type ProductCategory,
  type SubCategory,
  type AvailableSubCategory,
  isProductCategory,
  isSubCategory,
  isSubCategoryOf,
  getCategoryOptions,
  getSubCategoryOptions,
  getAvailableSubCategories,
  findProductCategoriesByTerm,
  findSubCategoriesByTerm,
};
