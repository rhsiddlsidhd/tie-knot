import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import MainLayout from "./layout";

vi.mock("../_components/Header", () => ({ Header: (): null => null }));

it("공개 레이아웃은 토스트 알림 영역을 추가하지 않는다", () => {
  render(<MainLayout>공개 페이지</MainLayout>);

  expect(screen.getByRole("main")).toHaveTextContent("공개 페이지");
  expect(
    screen.queryByRole("region", { name: /^Notifications/ }),
  ).not.toBeInTheDocument();
});
