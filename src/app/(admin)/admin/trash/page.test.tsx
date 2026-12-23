import { describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

import TrashPage from "./page";

describe("관리자 휴지통 페이지", () => {
  it("상품 휴지통으로 이동시킨다", () => {
    expect(() => TrashPage()).toThrow("NEXT_REDIRECT /admin/trash/products");
    expect(redirectMock).toHaveBeenCalledExactlyOnceWith(
      "/admin/trash/products",
    );
  });
});
