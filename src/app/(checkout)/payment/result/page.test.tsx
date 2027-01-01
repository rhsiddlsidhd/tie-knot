import { use } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// 빌드할 때는 주소의 쿼리를 알 수 없어 PaymentResult를 그리지 못하고 멈춘다.
const { pendingSearchParams } = vi.hoisted(() => ({
  pendingSearchParams: new Promise<never>(() => {}),
}));
vi.mock("./_components/PaymentResult", () => ({
  PaymentResult: () => use(pendingSearchParams),
}));

import PaymentResultPage from "./page";

describe("결제 결과 페이지", () => {
  it("주소의 결제 번호를 읽기 전에는 확인 중 안내를 보여준다", () => {
    render(<PaymentResultPage />);

    expect(screen.getByText("결제를 확인하고 있습니다")).toBeInTheDocument();
  });
});
