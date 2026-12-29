import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type * as MotionModule from "motion/react";
import { AnnouncementBar } from "./AnnouncementBar";

// motion은 동작 줄이기 설정을 파일에서 한 번만 읽어 저장하므로 matchMedia 대신 훅을 바꾼다.
const motionPreference = vi.hoisted(() => ({ isReduced: false }));

vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof MotionModule>()),
  useReducedMotion: () => motionPreference.isReduced,
}));

const ROTATING_ITEMS = [
  { id: "1", text: "첫 번째 공지", isActive: true },
  { id: "2", text: "두 번째 공지", isActive: true },
];

describe("AnnouncementBar", () => {
  it("서버에서 그린 첫 문구는 투명하지 않다", () => {
    const html = renderToString(<AnnouncementBar items={ROTATING_ITEMS} />);

    expect(html).toContain("첫 번째 공지");
    expect(html).not.toMatch(/opacity:\s*0(?![.\d])/);
  });

  describe("넘기는 간격이 지났을 때", () => {
    // 가짜 시계에서는 motion의 효과가 끝나지 않을 수 있어 간격을 줄이고 실제 시간으로 기다린다.
    const findNextAnnouncement = () =>
      screen.findByText("두 번째 공지", {}, { timeout: 2000 });

    afterEach(() => {
      motionPreference.isReduced = false;
    });

    it("다음 문구로 넘어간다", async () => {
      render(<AnnouncementBar items={ROTATING_ITEMS} interval={1000} />);

      expect(await findNextAnnouncement()).toBeInTheDocument();
    });

    it("동작 줄이기 설정이면 첫 문구를 유지한다", async () => {
      motionPreference.isReduced = true;
      render(<AnnouncementBar items={ROTATING_ITEMS} interval={1000} />);

      await expect(findNextAnnouncement()).rejects.toThrow();
      expect(screen.getByText("첫 번째 공지")).toBeInTheDocument();
    });
  });

  it("items가 비어있으면 아무것도 렌더하지 않는다", () => {
    const { container } = render(<AnnouncementBar items={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("선택한 인덱스에 공지가 없으면 아무것도 렌더하지 않는다", () => {
    const { container } = render(
      <AnnouncementBar
        items={[{ id: "1", text: "공지 문구", isActive: true }]}
        activeIndex={1}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("공지 문구와 링크 텍스트를 렌더한다", () => {
    render(
      <AnnouncementBar
        items={[
          {
            id: "1",
            text: "신규 가입 시 프리미엄 템플릿 즉시 할인!",
            link: "/signup",
            isActive: true,
          },
        ]}
      />,
    );

    expect(
      screen.getByText("신규 가입 시 프리미엄 템플릿 즉시 할인!"),
    ).toBeInTheDocument();
    expect(screen.getByText("지금 확인")).toBeInTheDocument();
  });

  it("링크가 없으면 CTA를 렌더하지 않는다", () => {
    render(
      <AnnouncementBar
        items={[{ id: "1", text: "공지 문구", isActive: true }]}
      />,
    );

    expect(screen.getByText("공지 문구")).toBeInTheDocument();
    expect(screen.queryByText("지금 확인")).not.toBeInTheDocument();
  });
});
