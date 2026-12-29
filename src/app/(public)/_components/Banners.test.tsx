import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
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

const SLIDE_WIDTH = 100;

// jsdom은 배치를 계산하지 않으므로 슬라이드가 가로로 나란히 놓인 크기를 준다.
const stubSlideLayout = () => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(
    SLIDE_WIDTH,
  );
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
    function (this: HTMLElement) {
      const isSlide = this.getAttribute("aria-roledescription") === "slide";
      const index = [...(this.parentElement?.children ?? [])].indexOf(this);
      return isSlide ? index * SLIDE_WIDTH : 0;
    },
  );
};

const stubReducedMotion = () => {
  const { matchMedia } = window;
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === "(prefers-reduced-motion: reduce)",
  }));
};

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

  it("위치 표시의 너비를 애니메이션으로 바꾸지 않는다", () => {
    render(
      <Banners
        promotions={[buildPromotion("first"), buildPromotion("second")]}
      />,
    );

    const mark = screen.getByRole("button", {
      name: "first 이름 보기",
    }).firstElementChild;

    expect(mark).toHaveClass("transition-colors");
    expect(mark).not.toHaveClass("transition-all");
  });

  describe("자동 넘김", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      stubSlideLayout();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    const renderBanners = () => {
      render(
        <Banners
          promotions={[
            buildPromotion("first"),
            buildPromotion("second"),
            buildPromotion("third"),
          ]}
        />,
      );
    };
    const getMark = (id: string) =>
      screen.getByRole("button", { name: `${id} 이름 보기` });

    it("5초가 지나면 다음 배너로 넘어간다", () => {
      renderBanners();

      act(() => vi.advanceTimersByTime(5000));

      expect(getMark("second")).toHaveAttribute("aria-current", "true");
    });

    it("동작 줄이기 설정이면 5초가 지나도 넘어가지 않는다", () => {
      stubReducedMotion();
      renderBanners();

      act(() => vi.advanceTimersByTime(5000));

      expect(getMark("first")).toHaveAttribute("aria-current", "true");
    });

    it("동작 줄이기 설정에서도 위치 표시를 누르면 이동하고 그 배너에 머문다", () => {
      stubReducedMotion();
      renderBanners();

      fireEvent.click(getMark("third"));
      expect(getMark("third")).toHaveAttribute("aria-current", "true");

      act(() => vi.advanceTimersByTime(5000));
      expect(getMark("third")).toHaveAttribute("aria-current", "true");
    });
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
