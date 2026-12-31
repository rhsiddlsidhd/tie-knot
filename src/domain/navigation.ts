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
import type { UserRole } from "@/domain/user";

interface NavigationItem {
  id: string;
  label: string;
  href: string;
  order?: number;
}

interface NavigationGroup {
  id: string;
  label: string;
  /** 대분류 화면 주소. 있으면 그 하위 경로까지 현재 위치로 본다. */
  href?: string;
  submenu: NavigationItem[];
  order?: number;
}

interface NavigationSection {
  groups: NavigationGroup[];
  links: NavigationItem[];
}

type NavigationEntry =
  | ({ kind: "group" } & NavigationGroup)
  | ({ kind: "link" } & NavigationItem);

// 넘겨받은 서브카테고리를 카테고리별 메뉴로 묶는다.
const buildCategoryNavigationItems = (
  availableSubCategories: readonly AvailableSubCategory[],
): NavigationGroup[] =>
  PRODUCT_CATEGORIES.flatMap((category): NavigationGroup[] => {
    const subCategories = availableSubCategories
      .filter((available) => available.category === category)
      .map(({ subCategory }) => subCategory);

    // 넘겨받은 서브카테고리가 없는 카테고리는 메뉴에서 뺀다
    if (subCategories.length === 0) return [];

    return [
      {
        id: category,
        label: PRODUCT_CATEGORY_LABELS[category],
        href: ROUTES.products.byCategory(category),
        submenu: subCategories.map(
          (subCategory): NavigationItem => ({
            id: subCategory,
            label: SUB_CATEGORY_LABELS[subCategory],
            href: ROUTES.products.bySubCategory(category, subCategory),
          }),
        ),
      },
    ];
  });

// 상수에 있는 모든 서브카테고리다. 공개 상품이 없는 것도 들어 있으며, 그 링크를
// 누르면 소분류 화면이 상품이 없다고 안내한다.
const buildAllSubCategoryPairs = (): AvailableSubCategory[] =>
  PRODUCT_CATEGORIES.flatMap((category) =>
    (SUB_CATEGORY_MAP[category] as readonly SubCategory[]).map(
      (subCategory): AvailableSubCategory => ({ category, subCategory }),
    ),
  );

// 그룹 주소가 없으면 하위 항목의 화면에서만 활성이다.
const isActiveNavigationGroup = (
  { href, submenu }: NavigationGroup,
  pathname: string,
): boolean =>
  href
    ? pathname === href || pathname.startsWith(`${href}/`)
    : submenu.some((item) => item.href === pathname);

// order가 없으면 묶음, 링크 순서로 둔다.
const buildSortedEntries = (
  groups: NavigationGroup[],
  links: NavigationItem[],
): NavigationEntry[] =>
  [
    ...groups.map((group, index) => ({
      ...group,
      kind: "group" as const,
      order: group.order ?? index,
    })),
    ...links.map((link, index) => ({
      ...link,
      kind: "link" as const,
      order: link.order ?? groups.length + index,
    })),
  ].sort((a, b) => a.order - b.order);

// 대시보드 경로는 모든 관리자 경로의 앞부분이라, 정확히 그 화면일 때만 일치로 본다.
const isWithinHref = (pathname: string, href: string): boolean =>
  pathname === href ||
  (href !== ROUTES.admin.dashboard && pathname.startsWith(`${href}/`));

// 하위 경로(/admin/products/new, /admin/products/{id}/edit)에서도 메뉴 하나가
// 활성으로 보이도록, 현재 경로를 포함하는 메뉴 경로 중 가장 긴 것을 고른다.
const findActiveHref = (pathname: string, hrefs: string[]): string | null => {
  // 휴지통은 메뉴에 없고 상품 목록에서 들어간다.
  const menuPathname =
    pathname === ROUTES.admin.deletedProducts
      ? ROUTES.admin.products.root
      : pathname;

  const [longestHref = null] = hrefs
    .filter((href) => isWithinHref(menuPathname, href))
    .sort((a, b) => b.length - a.length);

  return longestHref;
};

const CATEGORY_NAVIGATION_ITEMS: NavigationGroup[] =
  buildCategoryNavigationItems(buildAllSubCategoryPairs());

const GENERAL_NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: "products",
    label: "전체 상품",
    href: ROUTES.products.root,
  },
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
    order: 2,
  },
  {
    id: "reviews",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.reviews],
    href: ROUTES.admin.reviews,
    order: 3,
  },
  {
    id: "users",
    label: ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.users],
    href: ROUTES.admin.users,
    order: 4,
  },
];

type NavigationType = "MAIN" | "ADMIN";

const NAVIGATION_BY_TYPE: Readonly<Record<NavigationType, NavigationSection>> =
  {
    MAIN: {
      groups: CATEGORY_NAVIGATION_ITEMS,
      links: GENERAL_NAVIGATION_ITEMS,
    },
    ADMIN: { groups: adminNavigationGroups, links: adminNavigationLinks },
  };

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

const buildUserNavigationItems = (role?: UserRole): NavigationItem[] =>
  role === "ADMIN"
    ? [...ADMIN_NAVIGATION_ITEMS, ...USER_NAVIGATION_ITEMS]
    : USER_NAVIGATION_ITEMS;

export {
  buildCategoryNavigationItems,
  buildAllSubCategoryPairs,
  buildSortedEntries,
  buildUserNavigationItems,
  findActiveHref,
  isActiveNavigationGroup,
  NAVIGATION_BY_TYPE,
  ADMIN_PAGE_TITLE_BY_HREF,
  type NavigationSection,
  type NavigationItem,
  type NavigationGroup,
  type NavigationType,
};
