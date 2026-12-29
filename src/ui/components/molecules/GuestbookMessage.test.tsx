import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GuestbookMessage } from "./GuestbookMessage";

const message = "축하합니다. 두 분 오래오래 행복하세요.";

describe("GuestbookMessage", () => {
  let notifyResize = () => {};

  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notifyResize = callback;
        }
        observe() {}
        disconnect() {
          notifyResize = () => {};
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // jsdom은 높이를 계산하지 않으므로 잘린 상태에서 브라우저가 줄 값을 지정한다.
  const renderMessage = (fullHeight: number) => {
    render(<GuestbookMessage message={message} />);
    const text = screen.getByText(message);
    const size = { fullHeight };
    Object.defineProperties(text, {
      clientHeight: {
        get: () =>
          text.classList.contains("line-clamp-3")
            ? Math.min(size.fullHeight, 60)
            : size.fullHeight,
      },
      scrollHeight: { get: () => size.fullHeight },
    });
    act(() => notifyResize());
    return {
      text,
      resize: (nextFullHeight: number) => {
        size.fullHeight = nextFullHeight;
        act(() => notifyResize());
      },
    };
  };

  it("세 줄 안에 들어가는 글에는 더 보기 버튼이 없다", () => {
    renderMessage(60);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("세 줄이 넘는 글은 더 보기로 펼치고 접기로 되돌린다", async () => {
    const user = userEvent.setup();
    const { text } = renderMessage(120);
    expect(text).toHaveClass("line-clamp-3");

    const button = screen.getByRole("button", { name: "더 보기" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);

    expect(text).not.toHaveClass("line-clamp-3");
    expect(button).toHaveAccessibleName("접기");
    expect(button).toHaveAttribute("aria-expanded", "true");

    await user.click(button);

    expect(text).toHaveClass("line-clamp-3");
    expect(button).toHaveAccessibleName("더 보기");
  });

  it("펼친 동안 크기가 바뀌어도 접기 버튼이 남는다", async () => {
    const user = userEvent.setup();
    const { resize } = renderMessage(120);
    await user.click(screen.getByRole("button", { name: "더 보기" }));

    resize(140);

    expect(screen.getByRole("button", { name: "접기" })).toBeInTheDocument();
  });

  it("화면이 넓어져 글이 세 줄 안에 들어가면 더 보기 버튼을 없앤다", () => {
    const { resize } = renderMessage(80);
    expect(screen.getByRole("button", { name: "더 보기" })).toBeInTheDocument();

    resize(60);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
