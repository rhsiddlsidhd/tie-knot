import type {
  AvailableSubCategory,
  SubCategory,
} from "@/domain/product-category";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
  SUB_CATEGORY_MAP,
} from "@/domain/product-category";
import { ROUTES } from "@/domain/route";

interface NavigationItem {
  id: string;
  label: string;
  href: string;
  order?: number;
}

interface NavigationGroup {
  id: string;
  label: string;
  submenu: NavigationItem[];
  order?: number;
}

interface NavigationSection {
  groups: NavigationGroup[];
  links: NavigationItem[];
}

/**
 * 카테고리 nav는 "공개 상품이 하나라도 있는 서브카테고리"만 그린다 — 정적
 * SUB_CATEGORY_MAP 전체를 그리면 상품이 없는 서브카테고리 링크가 노출되고,
 * 클릭해도 `products/[category]/page.tsx`가 그 값을 쓸 수 없어 전체 목록으로
 * 되돌린다(링크는 있는데 아무 일도 안 일어나는 것처럼 보인다).
 */
const buildCategoryNavigationItems = (
  availableSubCategories: readonly AvailableSubCategory[],
): NavigationGroup[] =>
  PRODUCT_CATEGORIES.flatMap((category): NavigationGroup[] => {
    const subCategories = availableSubCategories
      .filter((available) => available.category === category)
      .map(({ subCategory }) => subCategory);

    // 서브카테고리가 하나도 없다 = 그 카테고리에 공개 상품이 없다
    if (subCategories.length === 0) return [];

    return [
      {
        id: category,
        label: PRODUCT_CATEGORY_LABELS[category],
        submenu: [
          {
            id: `${category}-all`,
            label: "전체보기",
            href: ROUTES.products.byCategory(category),
          },
          ...subCategories.map(
            (subCategory): NavigationItem => ({
              id: subCategory,
              label: SUB_CATEGORY_LABELS[subCategory],
              href: ROUTES.products.byCategory(category, subCategory),
            }),
          ),
        ],
      },
    ];
  });

// 서브카테고리 조회가 실패했을 때 nav를 통째로 비우지 않기 위한 폴백 입력이다.
const buildAllSubCategoryPairs = (): AvailableSubCategory[] =>
  PRODUCT_CATEGORIES.flatMap((category) =>
    (SUB_CATEGORY_MAP[category] as readonly SubCategory[]).map(
      (subCategory): AvailableSubCategory => ({ category, subCategory }),
    ),
  );

/**
 * usePathname()은 쿼리를 떼고 돌려주는데 서브카테고리 링크의 href는
 * `?subCategory=`를 달고 있다 — 활성 여부는 둘을 합친 href로 비교해야 한다.
 */
const resolveActiveNavigationHref = (
  pathname: string,
  subCategory: string | null,
): string =>
  subCategory ? `${pathname}?subCategory=${subCategory}` : pathname;

const CATEGORY_NAVIGATION_ITEMS: NavigationGroup[] =
  buildCategoryNavigationItems(buildAllSubCategoryPairs());

const GENERAL_NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: "support",
    label: "고객 센터",
    href: ROUTES.support,
  },
];

const ADMIN_PAGE_TITLE_BY_HREF = {
  [ROUTES.admin.dashboard]: "대시보드",
  [ROUTES.admin.orders]: "주문 관리",
  [ROUTES.admin.reviews]: "리뷰 관리",
  [ROUTES.admin.users]: "회원 관리",
  [ROUTES.admin.products.root]: "상품 목록",
  [ROUTES.admin.premiumFeatures.root]: "프리미엄 기능 목록",
  [ROUTES.admin.deletedProducts]: "휴지통",
} as const;

const adminNavigationGroups: NavigationGroup[] = [
  {
    id: "products",
    label: "상품 관리",
    order: 1,
    submenu: [
      {
        id: "products-list",
        label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.products.root],
        href: ROUTES.admin.products.root,
      },
      {
        id: "products-new",
        label: "상품 등록",
        href: ROUTES.admin.products.new,
      },
    ],
  },
  {
    id: "premium-features",
    label: "프리미엄 기능 관리",
    order: 2,
    submenu: [
      {
        id: "premium-features-list",
        label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.premiumFeatures.root],
        href: ROUTES.admin.premiumFeatures.root,
      },
      {
        id: "premium-features-new",
        label: "프리미엄 기능 등록",
        href: ROUTES.admin.premiumFeatures.new,
      },
    ],
  },
];

const adminNavigationLinks: NavigationItem[] = [
  {
    id: "dashboard",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.dashboard],
    href: ROUTES.admin.dashboard,
    order: 0,
  },
  {
    id: "orders",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.orders],
    href: ROUTES.admin.orders,
    order: 3,
  },
  {
    id: "reviews",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews],
    href: ROUTES.admin.reviews,
    order: 4,
  },
  {
    id: "users",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users],
    href: ROUTES.admin.users,
    order: 5,
  },
  {
    id: "deleted-products",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.deletedProducts],
    href: ROUTES.admin.deletedProducts,
    order: 6,
  },
  {
    id: "settings",
    label: "설정",
    href: ROUTES.admin.settings,
    order: 7,
  },
];

const authUserOrderNavigationGroups: NavigationGroup[] = [
  {
    id: "orders",
    label: "주문 정보",
    submenu: [
      {
        id: "orders-list",
        label: "주문 목록",
        href: ROUTES.myOrders.root,
      },
    ],
  },
];

const authUserProfileNavigationLinks: NavigationItem[] = [
  {
    id: "profile",
    label: "프로필",
    href: ROUTES.profile,
  },
];

const NAVIGATION_BY_TYPE: Readonly<
  Record<"MAIN" | "ADMIN" | "MY_ORDER" | "MY_PROFILE", NavigationSection>
> = {
  MAIN: { groups: CATEGORY_NAVIGATION_ITEMS, links: GENERAL_NAVIGATION_ITEMS },
  ADMIN: { groups: adminNavigationGroups, links: adminNavigationLinks },
  MY_ORDER: { groups: authUserOrderNavigationGroups, links: [] },
  MY_PROFILE: { groups: [], links: authUserProfileNavigationLinks },
};

// 메뉴에 등록된 경로의 라벨이다. 브레드크럼과 목록 화면 제목이 같은 이름을 쓰도록 여기서 한 번 만든다.
const NAVIGATION_LABEL_BY_HREF: Readonly<Record<string, string>> =
  Object.values(NAVIGATION_BY_TYPE).reduce<Record<string, string>>(
    (labelByHref, section) => {
      section.groups.forEach((group) => {
        group.submenu.forEach((subItem) => {
          labelByHref[subItem.href] = subItem.label;
        });
      });
      section.links.forEach((link) => {
        labelByHref[link.href] = link.label;
      });
      return labelByHref;
    },
    {},
  );

const ADMIN_NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: "dashboard",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.dashboard],
    href: ROUTES.admin.dashboard,
  },
];

const USER_NAVIGATION_ITEMS: NavigationItem[] = [
  { id: "profile", label: "프로필", href: ROUTES.profile },
  {
    id: "orders",
    label: "주문 정보",
    href: ROUTES.myOrders.root,
  },
];

export {
  buildCategoryNavigationItems,
  buildAllSubCategoryPairs,
  resolveActiveNavigationHref,
  CATEGORY_NAVIGATION_ITEMS,
  GENERAL_NAVIGATION_ITEMS,
  ADMIN_NAVIGATION_ITEMS,
  USER_NAVIGATION_ITEMS,
  NAVIGATION_BY_TYPE,
  NAVIGATION_LABEL_BY_HREF,
  ADMIN_PAGE_TITLE_BY_HREF,
  type NavigationSection,
  type NavigationItem,
  type NavigationGroup,
};
