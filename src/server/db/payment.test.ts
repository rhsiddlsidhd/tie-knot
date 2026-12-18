import "server-only";
import { expect, it } from "vitest";
import { PaymentModel } from "./payment";

it("결제 상태를 생략하면 승인 대기 상태로 시작한다", () => {
  expect(new PaymentModel().status).toBe("PENDING");
});
