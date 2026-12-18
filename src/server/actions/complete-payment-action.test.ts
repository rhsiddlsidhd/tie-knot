import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { completePaymentAction } from "./complete-payment-action";

vi.mock("@/server/data/payment", () => ({
  completePaymentService: vi.fn().mockResolvedValue("PAID"),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("결제가 완료되면 결제 상태를 반환하고 내 주문을 갱신한다", async () => {
  const result = await completePaymentAction("payment-1");
  expect(result).toEqual({ success: true, data: { status: "PAID" } });
  expect(revalidatePath).toHaveBeenCalledWith("/my-orders");
});
