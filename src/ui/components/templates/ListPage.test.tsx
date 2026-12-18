import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ListPage } from "@/ui/components/templates/ListPage";

describe("ListPage", () => {
  it("제목·설명·본문을 함께 배치한다", () => {
    render(
      <ListPage
        title="상품 목록"
        description="등록된 템플릿 상품을 관리합니다."
      >
        <p>목록 본문</p>
      </ListPage>,
    );

    expect(
      screen.getByRole("heading", { name: "상품 목록" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("등록된 템플릿 상품을 관리합니다."),
    ).toBeInTheDocument();
    expect(screen.getByText("목록 본문")).toBeInTheDocument();
  });

  it("설명이 없으면 제목과 본문만 렌더링한다", () => {
    render(
      <ListPage title="리뷰 관리">
        <p>목록 본문</p>
      </ListPage>,
    );

    expect(
      screen.getByRole("heading", { name: "리뷰 관리" }),
    ).toBeInTheDocument();
    expect(screen.getByText("목록 본문")).toBeInTheDocument();
  });

  it("actions를 본문이 아니라 제목 줄에 배치한다", () => {
    render(
      <ListPage title="상품 목록" actions={<a href="/new">상품 등록</a>}>
        <p>목록 본문</p>
      </ListPage>,
    );

    const titleRow = screen
      .getByRole("heading", { name: "상품 목록" })
      .closest("[data-slot='list-page-header']");
    if (!(titleRow instanceof HTMLElement))
      throw new Error("제목 줄을 찾지 못했습니다");
    expect(
      within(titleRow).getByRole("link", { name: "상품 등록" }),
    ).toBeInTheDocument();
    expect(within(titleRow).queryByText("목록 본문")).not.toBeInTheDocument();
  });
});
