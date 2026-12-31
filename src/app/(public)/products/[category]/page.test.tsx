import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PublicProductListPage } from "@/domain/product";
import type {
  AvailableSubCategory,
  ProductCategory,
  SubCategory,
} from "@/domain/product-category";

const {
  listPublicProductsMock,
  listAvailableSubCategoriesMock,
  notFoundMock,
  redirectMock,
} = vi.hoisted(() => ({
  listPublicProductsMock: vi.fn(),
  listAvailableSubCategoriesMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirectMock: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("@/server/data/product", () => ({
  listPublicProducts: listPublicProductsMock,
  listAvailableSubCategories: listAvailableSubCategoriesMock,
}));
vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
  redirect: redirectMock,
}));

vi.mock("../_components/ProductCatalog", () => ({
  ProductCatalog: ({
    firstPage,
    category,
    availableSubCategories,
    initialSubCategory = "all",
  }: {
    firstPage: PublicProductListPage;
    category: ProductCategory;
    availableSubCategories: SubCategory[];
    initialSubCategory?: SubCategory | "all";
  }) => (
    <div>
      category={category}:products=
      {firstPage.items.length}:available={availableSubCategories.join(",")}
      :initial=
      {initialSubCategory}
    </div>
  ),
}));

import ProductsPage, * as pageModule from "./page";

const emptyPage: PublicProductListPage = { items: [], nextCursor: null };

const buildParams = (category: string) => Promise.resolve({ category });

const buildAvailable = (
  category: ProductCategory,
  subCategories: SubCategory[],
): AvailableSubCategory[] =>
  subCategories.map((subCategory) => ({ category, subCategory }));

describe("상품 카테고리 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listAvailableSubCategoriesMock.mockResolvedValue([]);
    listPublicProductsMock.mockResolvedValue(emptyPage);
  });

  it("600초마다 다시 만든다", () => {
    expect(pageModule).toHaveProperty("revalidate", 600);
  });

  it("동적 렌더링을 강제하지 않는다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamic");
  });

  it("빌드 목록에 없는 주소도 요청을 받아 page가 판단한다", () => {
    expect(Object.keys(pageModule)).not.toContain("dynamicParams");
  });

  it("대분류 5개의 화면을 빌드할 때 만든다", async () => {
    const { generateStaticParams } = pageModule as {
      generateStaticParams?: () =>
        | { category: string }[]
        | Promise<{ category: string }[]>;
    };

    const params = (await generateStaticParams?.()) ?? [];

    expect(params.map(({ category }) => category).sort()).toEqual([
      "accessory",
      "ceremony",
      "favor",
      "guestbook",
      "invitation",
    ]);
  });

  it("유효하지 않은 카테고리 세그먼트면 notFound를 호출하고 상품을 조회하지 않는다", async () => {
    await expect(
      ProductsPage({ params: buildParams("invalid-category") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(listAvailableSubCategoriesMock).not.toHaveBeenCalled();
    expect(listPublicProductsMock).not.toHaveBeenCalled();
  });

  it("유효한 카테고리면 그 카테고리의 사용 가능한 서브카테고리를 조회한다", async () => {
    await ProductsPage({ params: buildParams("invitation") });

    expect(listAvailableSubCategoriesMock).toHaveBeenCalledWith("invitation");
  });

  it.each([
    { subCategory: "candle", description: "이 카테고리의 값" },
    { subCategory: "unknown", description: "없는 값" },
    {
      subCategory: "mobile-wedding-invitation",
      description: "다른 카테고리의 값",
    },
  ])(
    "쿼리 subCategory가 $description이어도 리다이렉트하지 않고 대분류 전체를 보여준다",
    async ({ subCategory }) => {
      const props = {
        params: buildParams("favor"),
        searchParams: Promise.resolve({ subCategory }),
      };

      render(await ProductsPage(props));

      expect(redirectMock).not.toHaveBeenCalled();
      expect(listPublicProductsMock.mock.calls[0]?.[0]).toStrictEqual({
        category: "favor",
      });
      expect(
        screen.getByText("category=favor:products=0:available=:initial=all"),
      ).toBeInTheDocument();
    },
  );

  it("조회한 상품/서브카테고리와 카테고리 라벨을 표시한다", async () => {
    listAvailableSubCategoriesMock.mockResolvedValue(
      buildAvailable("invitation", ["mobile-wedding-invitation"]),
    );
    listPublicProductsMock.mockResolvedValue({
      items: [{ id: "product-1", title: "봄맞이 청첩장" }],
      nextCursor: null,
    });

    render(await ProductsPage({ params: buildParams("invitation") }));

    expect(screen.getByRole("heading", { name: "초대장" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "category=invitation:products=1:available=mobile-wedding-invitation:initial=all",
      ),
    ).toBeInTheDocument();
  });
});
