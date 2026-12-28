import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { OrderFilters } from "./OrderFilters";

describe("OrderFilters", () => {
  it.each(["invitation", "favor"] as const)(
    "%s 카테고리를 골라도 상태 이름을 중립 이름으로 보여준다",
    (category) => {
      render(<OrderFilters category={category} />);

      const tabNames = screen.getAllByRole("tab").map((tab) => tab.textContent);
      expect(tabNames).toEqual([
        "전체",
        "주문대기",
        "결제완료",
        "완료",
        "취소",
      ]);
    },
  );
});
