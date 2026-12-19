import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { cancelOrderAction } from "./cancel-order-action";

vi.mock("@/server/data/order", () => ({
  cancelPendingOrderForCurrentUser: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

it("주문 취소에 성공하면 주문 ID를 반환하고 내 주문을 갱신한다", async () => {
  const result = await cancelOrderAction("order-1");
  expect(result).toEqual({ success: true, data: { orderId: "order-1" } });
  expect(revalidatePath).toHaveBeenCalledWith("/my-orders");
});
