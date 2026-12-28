import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Promotion } from "../_constants/promotions";
import { Banners } from "./Banners";

const buildPromotion = (id: string): Promotion => ({
  id,
  endsAt: null,
  content: {
    label: `${id} 이름`,
    title: `${id} 제목`,
    description: `${id} 설명`,
    badge: `${id} 배지`,
    image: `${id}.webp`,
    cta: { label: `${id} 버튼`, href: `/${id}` },
  },
});

describe("Banners", () => {
  it("받은 프로모션마다 제목과 이동 버튼을 보여준다", () => {
    render(
      <Banners
        promotions={[buildPromotion("first"), buildPromotion("second")]}
      />,
    );

    expect(
      screen
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(["first 제목", "second 제목"]);
    expect(screen.getByRole("link", { name: "first 버튼" })).toHaveAttribute(
      "href",
      "/first",
    );
    expect(screen.getByRole("link", { name: "second 버튼" })).toHaveAttribute(
      "href",
      "/second",
    );
  });

  it("프로모션이 여러 개면 위치 표시를 보여주고 첫 번째를 현재 위치로 알린다", () => {
    render(
      <Banners
        promotions={[buildPromotion("first"), buildPromotion("second")]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "first 이름 보기" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      screen.getByRole("button", { name: "second 이름 보기" }),
    ).toHaveAttribute("aria-current", "false");
  });

  it("프로모션이 하나면 위치 표시를 보여주지 않는다", () => {
    render(<Banners promotions={[buildPromotion("only")]} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("프로모션이 없으면 아무것도 보여주지 않는다", () => {
    const { container } = render(<Banners promotions={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
