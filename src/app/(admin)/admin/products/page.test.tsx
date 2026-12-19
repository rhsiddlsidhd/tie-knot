import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { verifySessionMock, searchParams } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
  searchParams: new URLSearchParams(),
}));
vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("./_components/AdminProductsTable", () => ({
  AdminProductsTable: () => <div>상품 테이블</div>,
}));

import ProductsPage from "./page";

describe("관리자 상품 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParams.delete("softDeleted");
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("ADMIN 권한을 확인한 뒤 상품 테이블을 렌더링한다", async () => {
    render(await ProductsPage());

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(screen.getByText("상품 테이블")).toBeInTheDocument();
  });

  it("인증에 실패하면(verifySession이 throw) 테이블을 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(ProductsPage()).rejects.toThrow("redirect");
  });

  it("상품 목록에서는 제목·설명·휴지통 이동·등록 링크를 보여준다", async () => {
    render(await ProductsPage());

    expect(
      screen.getByRole("heading", { name: "상품 목록" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("등록된 템플릿 상품을 관리합니다."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "휴지통" })).toHaveAttribute(
      "href",
      "/admin/products?softDeleted=true",
    );
    expect(screen.getByRole("link", { name: "상품 등록" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
  });

  it("휴지통에서는 제목·설명·상품 목록 이동 링크를 보여주고 등록 링크를 숨긴다", async () => {
    searchParams.set("softDeleted", "true");
    render(await ProductsPage());

    expect(screen.getByRole("heading", { name: "휴지통" })).toBeInTheDocument();
    expect(
      screen.getByText("삭제된 상품을 조회하고 복구합니다."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
    expect(
      screen.queryByRole("link", { name: "상품 등록" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["앞뒤 공백이 있어도", [" true "]],
    ["같은 이름이 여러 번 오면 첫 값을 따라", ["true", "false"]],
  ])(
    "softDeleted 값이 %s 목록과 같은 기준으로 휴지통을 판정한다",
    async (_case, softDeleted) => {
      for (const value of softDeleted) {
        searchParams.append("softDeleted", value);
      }
      render(await ProductsPage());

      expect(
        screen.getByRole("heading", { name: "휴지통" }),
      ).toBeInTheDocument();
    },
  );
});
