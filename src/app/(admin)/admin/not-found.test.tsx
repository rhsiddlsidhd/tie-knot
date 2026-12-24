import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import NotFound from "./not-found";

describe("관리자 404 화면", () => {
  it("항목을 찾을 수 없다고 알리고 대시보드로 가는 링크를 보여준다", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "요청한 항목을 찾을 수 없습니다",
      }),
    ).toBeVisible();
    expect(
      screen.getByText("삭제되었거나 주소가 올바르지 않을 수 있습니다."),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "대시보드로 이동" }),
    ).toHaveAttribute("href", "/admin");
  });
});
