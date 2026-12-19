import "server-only";
import { expect, it, vi } from "vitest";
import { syncPayment } from "./payment";

vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("@/server/db/order", () => ({
  OrderModel: { findOne: async () => ({ merchantUid: "order-1" }) },
}));
vi.mock("@portone/server-sdk", () => ({
  PortOneClient: () => ({
    payment: { getPayment: async () => ({ status: "toString" }) },
  }),
  PortOneError: class extends Error {},
}));

it("객체에서 상속된 이름이 결제 상태로 오면 외부 서비스 오류를 던진다", async () => {
  await expect(syncPayment("order-1")).rejects.toMatchObject({
    category: "EXTERNAL_SERVICE",
    message: "알 수 없는 결제 상태: toString",
  });
});
