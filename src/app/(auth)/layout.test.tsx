import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AuthLayout from "./layout";

it("제목이 아닌 홈 링크로 로고를 페이지 내용보다 먼저 보여준다", () => {
  render(
    <AuthLayout>
      <h1>로그인</h1>
    </AuthLayout>,
  );

  const logo = screen.getByRole("link", { name: "Tie Knot" });
  const title = screen.getByRole("heading", { name: "로그인" });
  expect(logo).toHaveAttribute("href", "/");
  expect(logo.compareDocumentPosition(title)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
  expect(screen.getAllByRole("heading")).toEqual([title]);
});
