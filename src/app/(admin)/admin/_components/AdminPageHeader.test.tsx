import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { Plus } from "lucide-react";
import { AdminPageHeader } from "./AdminPageHeader";

describe("AdminPageHeader", () => {
  it("제목과 설명을 간격 래퍼 없이 머리말 하나로 렌더링한다", () => {
    const { container } = render(
      <AdminPageHeader
        title="상품 목록"
        description="등록된 템플릿 상품을 관리합니다."
      />,
    );

    expect(container.childElementCount).toBe(1);
    expect(container.firstElementChild).toHaveAttribute(
      "data-slot",
      "admin-page-header",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "상품 목록" }),
    ).toBeVisible();
    expect(screen.getByText("등록된 템플릿 상품을 관리합니다.")).toBeVisible();
  });

  it("설명과 링크가 없으면 제목만 렌더링한다", () => {
    const { container } = render(<AdminPageHeader title="리뷰 관리" />);

    expect(container).toHaveTextContent(/^리뷰 관리$/);
  });

  it("links를 머리말 안에 넘긴 순서대로 같은 모양의 링크로 배치한다", () => {
    const { container } = render(
      <AdminPageHeader
        title="상품 목록"
        links={[
          { label: "휴지통", href: "/deleted" },
          { label: "상품 등록", href: "/new", icon: Plus },
        ]}
      />,
    );

    const header = container.querySelector<HTMLElement>(
      "[data-slot='admin-page-header']",
    );
    if (!header) throw new Error("머리말을 찾지 못했습니다");
    const links = within(header).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["휴지통", "/deleted"],
      ["상품 등록", "/new"],
    ]);
    expect(links[0]?.className).toBe(links[1]?.className);
    expect(links[0]).toHaveClass("border");
    expect(links[0]?.querySelector("svg")).toBeNull();
    expect(links[1]?.querySelector("svg")).toHaveClass("lucide-plus");
  });
});
