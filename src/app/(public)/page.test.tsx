import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { buildProductCardInput } from "@test/support/factories/build-product-card-input";

const { listPopularProductsStub, listNewProductsStub } = vi.hoisted(() => ({
  listPopularProductsStub: vi.fn(),
  listNewProductsStub: vi.fn(),
}));

vi.mock("@/server/data/product", () => ({
  listPopularProducts: listPopularProductsStub,
  listNewProducts: listNewProductsStub,
}));

import HomePage, { revalidate } from "./page";

describe("홈 페이지", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-01T00:00:00+09:00"));
    listPopularProductsStub.mockResolvedValue([
      buildProductCardInput({ id: "popular", title: "좋아요 많은 상품" }),
    ]);
    listNewProductsStub.mockResolvedValue([
      buildProductCardInput({ id: "new", title: "방금 등록한 상품" }),
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("10분 ISR 주기를 사용한다", () => {
    expect(revalidate).toBe(600);
  });

  it("조회한 상품을 인기 상품과 신상품 영역에 각각 보여준다", async () => {
    render(await HomePage());

    expect(
      within(screen.getByRole("region", { name: "인기 상품" })).getByRole(
        "heading",
        { name: "좋아요 많은 상품" },
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "신상품" })).getByRole(
        "heading",
        { name: "방금 등록한 상품" },
      ),
    ).toBeInTheDocument();
  });

  it("인기 상품에만 순위를 붙인다", async () => {
    render(await HomePage());

    expect(
      within(screen.getByRole("region", { name: "인기 상품" })).getByText(
        "인기 1위",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "신상품" })).queryByText(
        /인기 \d+위/,
      ),
    ).not.toBeInTheDocument();
  });

  it("프로모션, 카테고리, 인기 상품, 신상품 순서로 보여준다", async () => {
    render(await HomePage());

    expect(
      screen
        .getAllByRole("region")
        .map((region) => region.getAttribute("aria-label")),
    ).toEqual(["프로모션", "카테고리 둘러보기", "인기 상품", "신상품"]);
  });

  it("상품이 없는 영역만 숨기고 나머지는 보여준다", async () => {
    listPopularProductsStub.mockResolvedValue([]);

    render(await HomePage());

    expect(
      screen.queryByRole("region", { name: "인기 상품" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "신상품" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "샘플 미리보기" }),
    ).toBeInTheDocument();
  });

  it("마감이 지난 할인 배너는 보여주지 않는다", async () => {
    vi.setSystemTime(new Date("2027-12-26T00:00:00+09:00"));

    render(await HomePage());

    expect(
      screen.queryByRole("link", { name: "지금 할인받기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "후기 보러가기" }),
    ).toBeInTheDocument();
  });

  it("최상위 제목은 하나만 둔다", async () => {
    render(await HomePage());

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it.each([
    ["인기 상품", listPopularProductsStub],
    ["신상품", listNewProductsStub],
  ])("%s 조회가 실패하면 오류를 숨기지 않고 던진다", async (_name, stub) => {
    stub.mockRejectedValue(new Error("조회 실패"));

    await expect(HomePage()).rejects.toThrow("조회 실패");
  });
});
