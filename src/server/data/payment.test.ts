import "server-only";
import { expect, it, vi } from "vitest";
import { mapPortOnePaymentMethod, syncPayment } from "./payment";

vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("@/server/db/order", () => ({
  OrderModel: { findOne: async () => ({ merchantUid: "order-1" }) },
}));
const { createClient } = vi.hoisted(() => ({
  createClient: vi.fn(() => ({
    payment: { getPayment: async () => ({ status: "toString" }) },
  })),
}));
vi.mock("@portone/server-sdk", () => ({
  PortOneClient: createClient,
  PortOneError: class extends Error {},
}));

it("객체에서 상속된 이름이 결제 상태로 오면 외부 서비스 오류를 던진다", async () => {
  await expect(syncPayment("order-1")).rejects.toMatchObject({
    category: "EXTERNAL_SERVICE",
    message: "알 수 없는 결제 상태: toString",
  });
});

it("가상계좌 응답에 계좌번호만 있으면 입금 기한과 은행 등 미수신 필드를 생략한다", () => {
  const { methodDetail } = mapPortOnePaymentMethod({
    type: "PaymentMethodVirtualAccount",
    accountNumber: "123",
  });
  expect(methodDetail?.virtualAccount).toStrictEqual({ accountNumber: "123" });
});

it("PortOne 주소가 설정되지 않으면 SDK에 baseUrl을 전달하지 않는다", async () => {
  vi.resetModules();
  vi.stubEnv("PORTONE_API_BASE_URL", undefined);
  try {
    await import("./payment");
    expect(createClient.mock.calls.at(-1)).toStrictEqual([
      { secret: process.env.PORTONE_API_SECRET },
    ]);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("카드 응답에 포인트 미사용이 명시되면 false만 보존한다", () => {
  const { methodDetail } = mapPortOnePaymentMethod({
    type: "PaymentMethodCard",
    pointUsed: false,
  });
  expect(methodDetail?.card).toStrictEqual({ pointUsed: false });
});

it("상품권 응답에 승인번호만 있으면 종류를 생략한다", () => {
  const { methodDetail } = mapPortOnePaymentMethod({
    type: "PaymentMethodGiftCertificate",
    approvalNumber: "123",
  });
  expect(methodDetail?.giftCertificate).toStrictEqual({
    approvalNumber: "123",
  });
});

it.each([
  { method: { type: "PaymentMethodTransfer" }, key: "transfer" },
  { method: { type: "PaymentMethodMobile" }, key: "mobile" },
  { method: { type: "PaymentMethodEasyPay" }, key: "easyPay" },
  {
    method: { type: "PaymentMethodConvenienceStore" },
    key: "convenienceStore",
  },
] satisfies {
  method: Parameters<typeof mapPortOnePaymentMethod>[0];
  key: string;
}[])("$key 응답에 세부 정보가 없으면 빈 객체로 기록한다", ({ method, key }) => {
  const { methodDetail } = mapPortOnePaymentMethod(method);
  expect(methodDetail).toStrictEqual({ type: method.type, [key]: {} });
});
