import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

describe("NotFound", () => {
  it("없는 주소를 열면 안내 문구와 홈으로 가는 링크를 보여준다", () => {
    render(<NotFound />);

    expect(
      screen.getByRole("heading", { name: "페이지를 찾을 수 없습니다" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/요청하신 청첩장 또는 페이지가/)).toHaveTextContent(
      /존재하지 않거나 삭제되었습니다\./,
    );
    expect(
      screen.getByRole("link", { name: "홈으로 돌아가기" }),
    ).toHaveAttribute("href", "/");
  });
});
