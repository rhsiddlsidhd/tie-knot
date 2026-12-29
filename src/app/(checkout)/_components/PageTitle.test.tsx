import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { usePathnameMock } = vi.hoisted(() => ({ usePathnameMock: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: usePathnameMock }));

import { PageTitle } from "./PageTitle";

describe("PageTitle", () => {
  beforeEach(() => {
    usePathnameMock.mockReset();
  });

  it("주문 화면에서는 제목과 안내 문구를 보여준다", () => {
    usePathnameMock.mockReturnValue("/payment");
    render(<PageTitle />);

    expect(
      screen.getByRole("heading", { level: 1, name: "주문하기" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("안전하고 빠른 결제를 진행해주세요"),
    ).toBeInTheDocument();
  });

  it.each(["/payment/success", "/payment-result"])(
    "제목이 정해지지 않은 %s에서는 빈 영역도 그리지 않는다",
    (pathname) => {
      usePathnameMock.mockReturnValue(pathname);
      const { container } = render(<PageTitle />);

      expect(container).toBeEmptyDOMElement();
    },
  );
});
