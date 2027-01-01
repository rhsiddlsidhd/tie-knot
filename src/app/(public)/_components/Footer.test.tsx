import { describe, it, expect } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("브랜드명과 갱신된 저작권 표기를 렌더한다", () => {
    render(<Footer />);

    expect(screen.getByText("Tie Knot")).toBeInTheDocument();
    expect(
      screen.getByText("© 2026 Tie Knot. All rights reserved."),
    ).toBeInTheDocument();
  });

  it('href="#" 데드링크를 렌더하지 않는다', () => {
    const { container } = render(<Footer />);

    const deadLinks = container.querySelectorAll('a[href="#"]');
    expect(deadLinks).toHaveLength(0);
  });

  it.each([
    { title: "이용약관", firstHeading: "제1조 (목적)" },
    { title: "개인정보 처리방침", firstHeading: "1. 수집하는 개인정보 항목" },
  ])(
    "$title 버튼을 Tab과 Enter로 열고 Escape로 닫으면 포커스가 버튼으로 돌아온다",
    async ({ title, firstHeading }) => {
      const user = userEvent.setup();
      render(<Footer />);
      const trigger = screen.getByRole("button", { name: title });
      const tabbableCount = document.querySelectorAll("a[href], button").length;
      for (let count = 0; count < tabbableCount; count++) {
        await user.tab();
        if (document.activeElement === trigger) break;
      }
      expect(trigger).toHaveFocus();

      await user.keyboard("{Enter}");

      const dialog = screen.getByRole("dialog", { name: title });
      expect(
        within(dialog).getByRole("heading", { name: firstHeading }),
      ).toBeInTheDocument();

      await user.keyboard("{Escape}");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );
});
