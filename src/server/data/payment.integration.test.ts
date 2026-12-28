import "server-only";
import { assert, describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { insertOrder } from "@test/support/setup/insert-order";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { insertProduct } from "@test/support/setup/seed-product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { ProductModel } from "@/server/db/product";
import { OrderModel } from "@/server/db/order";
import { PaymentModel } from "@/server/db/payment";
import type * as AuthModule from "@/server/data/auth";

const { getPaymentMock } = vi.hoisted(() => ({
  getPaymentMock: vi.fn(),
}));

vi.mock("@portone/server-sdk", () => {
  class PortOneError extends Error {}
  // 실제 SDK와 동일: RestError extends PortOneError, data를 들고 message는 data.message에서 뽑는다
  class RestError extends PortOneError {
    data: { type: string; message?: string };
    constructor(data: { type: string; message?: string }) {
      super(data.message);
      this.data = data;
    }
  }
  return {
    PortOneClient: () => ({
      payment: { getPayment: getPaymentMock },
    }),
    PortOneError,
    RestError,
  };
});

// 세션 조회만 대체한다 — 쿠키/JWT는 이 파일의 검증 대상이 아니고, 나머지 auth 구현은
// 그대로 둔다(partial mock, order.integration.test.ts와 동일 패턴).
const { authState } = vi.hoisted(() => ({ authState: { userId: "" } }));

vi.mock("@/server/data/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return {
    ...actual,
    requireAuth: async () => ({
      userId: authState.userId,
      email: "buyer@example.com",
      role: "USER",
    }),
  };
});

import { PortOneError, RestError } from "@portone/server-sdk";
import { syncPayment, completePayment } from "@/server/data/payment";

describe("payment", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const setupProductAndOrder = async (quantity: number) => {
    const productInput = buildProductInput({ price: 9900 });
    await insertProduct(productInput);
    const savedProduct = await ProductModel.findOne({
      title: productInput.title,
    })
      .lean()
      .orFail();

    const order = await insertOrder(
      buildOrderInput({
        product: {
          productId: savedProduct._id.toString(),
          title: productInput.title,
          thumbnail: productInput.thumbnail,
          productType: savedProduct.productType,
          category: savedProduct.category,
          pricing: { originalPrice: 9900, discountedPrice: 9900 },
          quantity,
          selectedFeatures: [],
        },
      }),
    );

    return { savedProduct, order };
  };

  const paidPayload = (
    merchantUid: string,
    productId: string,
    amount: number,
  ) => ({
    status: "PAID" as const,
    id: merchantUid,
    customData: JSON.stringify({ productId }),
    amount: { paid: amount },
    orderName: "아무거나",
    transactionId: "txn_1",
    channel: { pgProvider: "TOSSPAYMENTS" },
    pgTxId: "pgtid_1",
    paidAt: new Date().toISOString(),
    receiptUrl: "https://receipt.example.com",
  });

  describe("PAID 상태 처리", () => {
    it("order.product.quantity만큼 salesCount가 증가하고 Order가 CONFIRMED로 전이된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(2);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      const result = await syncPayment(order.merchantUid);

      expect(result.success).toBe(true);
      const updatedProduct = await ProductModel.findById(
        savedProduct._id,
      ).lean();
      expect(updatedProduct?.salesCount).toBe(2);
    });

    it("Order.confirmedAt이 결제 완료 시점으로 세팅된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      const before = new Date();
      await syncPayment(order.merchantUid);
      const after = new Date();

      const updatedOrder = await OrderModel.findById(order._id).lean();
      const confirmedAt = updatedOrder?.confirmedAt;
      assert.instanceOf(confirmedAt, Date);
      expect(confirmedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(confirmedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it("동일 PAID 동기화를 재시도해도 salesCount는 한 번만 증가한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      await syncPayment(order.merchantUid);
      await syncPayment(order.merchantUid);

      const updatedProduct = await ProductModel.findById(
        savedProduct._id,
      ).lean();
      expect(updatedProduct?.salesCount).toBe(1);
      expect(
        await PaymentModel.countDocuments({ merchantUid: order.merchantUid }),
      ).toBe(1);
    });

    it("청첩장 발행으로 COMPLETED가 된 주문은 webhook 재전송에도 되돌아가지 않는다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );
      await syncPayment(order.merchantUid);
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { orderStatus: "COMPLETED" } },
      );

      await syncPayment(order.merchantUid);

      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("COMPLETED");
      const updatedProduct = await ProductModel.findById(
        savedProduct._id,
      ).lean();
      expect(updatedProduct?.salesCount).toBe(1);
    });

    it.each([
      { name: "1원 적으면", diff: -1 },
      { name: "1원 많으면", diff: 1 },
    ])(
      "결제 금액이 주문 금액보다 $name AppError(VALIDATION)를 던지고 아무것도 저장하지 않는다",
      async ({ diff }) => {
        const { savedProduct, order } = await setupProductAndOrder(1);
        getPaymentMock.mockResolvedValue(
          paidPayload(
            order.merchantUid,
            savedProduct._id.toString(),
            order.finalPrice + diff,
          ),
        );

        await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
          code: "VALIDATION",
        });

        const updatedProduct = await ProductModel.findById(
          savedProduct._id,
        ).lean();
        expect(updatedProduct?.salesCount).toBe(0);
        const updatedOrder = await OrderModel.findById(order._id).lean();
        expect(updatedOrder?.orderStatus).toBe("PENDING");
        expect(
          await PaymentModel.countDocuments({ merchantUid: order.merchantUid }),
        ).toBe(0);
      },
    );

    it.each([
      {
        name: "휴지통으로 옮겨져도",
        remove: (id: mongoose.Types.ObjectId) =>
          ProductModel.updateOne({ _id: id }, { deletedAt: new Date() }),
      },
      {
        name: "영구 삭제되어도",
        remove: (id: mongoose.Types.ObjectId) =>
          ProductModel.deleteOne({ _id: id }),
      },
    ])("결제 도중 상품이 $name 금액이 맞으면 통과한다", async ({ remove }) => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      await remove(savedProduct._id);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      await expect(syncPayment(order.merchantUid)).resolves.toMatchObject({
        success: true,
      });

      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("CONFIRMED");
    });

    it("휴지통으로 옮긴 상품도 결제가 끝나면 판매량이 늘어난다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      await ProductModel.updateOne(
        { _id: savedProduct._id },
        { deletedAt: new Date("2026-01-01T00:00:00Z"), salesCount: 4 },
      );
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      await syncPayment(order.merchantUid);

      const product = await ProductModel.findById(savedProduct._id).lean();
      expect(product?.salesCount).toBe(5);
    });

    it("결제 도중 상품이 삭제되어도 금액이 다르면 검증 실패로 처리한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      await ProductModel.deleteOne({ _id: savedProduct._id });
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice - 1,
        ),
      );

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it("주문명이 주문에 저장한 상품명과 같으면 경고하지 않는다", async () => {
      const warnSpy = vi.spyOn(console, "warn");
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        orderName: order.product.title,
      });

      await syncPayment(order.merchantUid);

      expect(warnSpy).not.toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it("customData에 productId가 없으면 검증 실패로 처리한다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(order.merchantUid, "unused", order.finalPrice),
        customData: JSON.stringify({}),
      });

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it("customData의 productId가 주문의 상품과 다르면 검증 실패로 처리한다", async () => {
      const { order } = await setupProductAndOrder(1);
      const missingProductId = new mongoose.Types.ObjectId().toString();
      getPaymentMock.mockResolvedValue(
        paidPayload(order.merchantUid, missingProductId, order.finalPrice),
      );

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it("PortOne 응답의 id가 실제 merchantUid와 다르면 주문을 못 찾아 검증 실패로 처리한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          "다른-merchantUid",
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it("트랜잭션 도중(salesCount 반영 단계) 실패하면 Payment 생성과 Order 상태 전이도 함께 롤백된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(2);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );
      const findByIdAndUpdateSpy = vi
        .spyOn(ProductModel, "findByIdAndUpdate")
        .mockRejectedValueOnce(new Error("의도적 트랜잭션 중단"));

      await expect(syncPayment(order.merchantUid)).rejects.toThrow(
        "의도적 트랜잭션 중단",
      );

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment).toBeNull();

      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("PENDING");

      const updatedProduct = await ProductModel.findById(
        savedProduct._id,
      ).lean();
      expect(updatedProduct?.salesCount).toBe(0);

      findByIdAndUpdateSpy.mockRestore();
    });
  });

  describe("결제수단(payMethod/methodDetail) 매핑", () => {
    it("카드 결제: payMethod=CARD, methodDetail.card에 SDK 필드 그대로 저장된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodCard",
          card: {
            publisher: "kb",
            issuer: "kb",
            brand: "MASTER",
            number: "1234-****-****-5678",
          },
          approvalNumber: "app-1",
          installment: { month: 3, isInterestFree: true },
          pointUsed: false,
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("CARD");
      expect(payment?.methodDetail?.type).toBe("PaymentMethodCard");
      expect(payment?.methodDetail?.card).toMatchObject({
        publisher: "kb",
        number: "1234-****-****-5678",
        approvalNumber: "app-1",
        installment: { month: 3, isInterestFree: true },
        pointUsed: false,
      });
    });

    it("가상계좌: payMethod=VIRTUAL_ACCOUNT, 날짜 필드가 Date로 변환되어 저장된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      const expiredAt = new Date("2026-08-01T00:00:00.000Z").toISOString();
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodVirtualAccount",
          bank: "KOOKMIN",
          accountNumber: "110-1234-5678",
          expiredAt,
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("VIRTUAL_ACCOUNT");
      expect(payment?.methodDetail?.virtualAccount?.accountNumber).toBe(
        "110-1234-5678",
      );
      expect(
        payment?.methodDetail?.virtualAccount?.expiredAt?.toISOString(),
      ).toBe(expiredAt);
    });

    it("계좌이체: payMethod=TRANSFER로 매핑된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodTransfer",
          bank: "SHINHAN",
          accountNumber: "110-9999",
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("TRANSFER");
      expect(payment?.methodDetail?.transfer?.bank).toBe("SHINHAN");
    });

    it("휴대폰: payMethod=MOBILE로 매핑된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: { type: "PaymentMethodMobile", phoneNumber: "01000000000" },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("MOBILE");
      expect(payment?.methodDetail?.mobile?.phoneNumber).toBe("01000000000");
    });

    it("간편결제: payMethod=EASY_PAY로 매핑된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodEasyPay",
          provider: "KAKAOPAY",
          easyPayMethod: { type: "CARD" },
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("EASY_PAY");
      expect(payment?.methodDetail?.easyPay?.provider).toBe("KAKAOPAY");
    });

    it("상품권: payMethod=GIFT_CERTIFICATE로 매핑된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodGiftCertificate",
          giftCertificateType: "CULTURELAND",
          approvalNumber: "gc-1",
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBe("GIFT_CERTIFICATE");
      expect(payment?.methodDetail?.giftCertificate?.approvalNumber).toBe(
        "gc-1",
      );
    });

    it("편의점: 우리 PAY_METHOD 6종에 없으므로 payMethod는 비워두고 methodDetail만 기록한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: {
          type: "PaymentMethodConvenienceStore",
          convenienceStoreBrand: "CU",
        },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBeUndefined();
      expect(payment?.methodDetail?.type).toBe("PaymentMethodConvenienceStore");
    });

    it("인식 불가한 type 값이면 Unrecognized로 폴백해 흔적을 남긴다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        ...paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
        method: { type: "PaymentMethodFutureThing" },
      });

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBeUndefined();
      expect(payment?.methodDetail?.type).toBe("Unrecognized");
    });

    it("method 자체가 없으면 payMethod/methodDetail 둘 다 비운다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      await syncPayment(order.merchantUid);

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.payMethod).toBeUndefined();
      expect(payment?.methodDetail).toBeUndefined();
    });
  });

  describe("FAILED 상태 처리", () => {
    it("salesCount를 증가시키지 않고 Order를 CANCELLED로 전이시킨다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(3);
      const failedAt = new Date().toISOString();

      getPaymentMock.mockResolvedValue({
        status: "FAILED",
        id: order.merchantUid,
        failedAt,
        failure: { reason: "카드 한도 초과" },
      });

      const result = await syncPayment(order.merchantUid);

      expect(result.success).toBe(false);
      const updatedProduct = await ProductModel.findById(
        savedProduct._id,
      ).lean();
      expect(updatedProduct?.salesCount).toBe(0);

      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("CANCELLED");
      expect(updatedOrder?.cancelReason).toBe("카드 한도 초과");
      expect(updatedOrder?.cancelledAt?.toISOString()).toBe(failedAt);
      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.status).toBe("FAILED");
    });

    it("이미 Payment 문서가 있으면 새로 만들지 않고 최신 실패 내용으로 갱신한다", async () => {
      const { order } = await setupProductAndOrder(1);
      const failedPayload = (failedAt: string, reason: string) => ({
        status: "FAILED",
        id: order.merchantUid,
        failedAt,
        failure: { reason },
      });
      getPaymentMock.mockResolvedValueOnce(
        failedPayload("2026-08-10T00:00:00.000Z", "카드 한도 초과"),
      );
      await syncPayment(order.merchantUid);
      getPaymentMock.mockResolvedValueOnce(
        failedPayload("2026-08-10T00:05:00.000Z", "잔액 부족"),
      );

      await syncPayment(order.merchantUid);

      const payments = await PaymentModel.find({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payments).toHaveLength(1);
      expect(payments[0]).toMatchObject({
        status: "FAILED",
        failReason: "잔액 부족",
        failedAt: new Date("2026-08-10T00:05:00.000Z"),
      });
    });

    it("트랜잭션 도중(Order 상태 전이 단계) 실패하면 이미 생성된 Payment도 함께 롤백된다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        status: "FAILED",
        id: order.merchantUid,
        failedAt: new Date().toISOString(),
        failure: { reason: "카드 한도 초과" },
      });
      const saveSpy = vi
        .spyOn(OrderModel.prototype, "save")
        .mockRejectedValueOnce(new Error("의도적 트랜잭션 중단"));

      await expect(syncPayment(order.merchantUid)).rejects.toThrow(
        "의도적 트랜잭션 중단",
      );

      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment).toBeNull();

      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("PENDING");

      saveSpy.mockRestore();
    });
  });

  describe("webhook 취소 상태 처리", () => {
    it("PAID 이후 CANCELLED 동기화는 Payment/Order를 취소하고 판매 수량을 한 번만 되돌린다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(2);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );
      await syncPayment(order.merchantUid);

      const cancelledAt = new Date().toISOString();
      getPaymentMock.mockResolvedValue({
        status: "CANCELLED",
        id: order.merchantUid,
        transactionId: "txn_1",
        cancelledAt,
        amount: { paid: order.finalPrice, cancelled: order.finalPrice },
        cancellations: [
          {
            status: "SUCCEEDED",
            totalAmount: order.finalPrice,
            reason: "고객 요청",
            cancelledAt,
          },
        ],
      });

      await syncPayment(order.merchantUid);
      await syncPayment(order.merchantUid);

      expect(
        await PaymentModel.findOne({ merchantUid: order.merchantUid }).lean(),
      ).toMatchObject({
        status: "CANCELLED",
        cancelAmount: order.finalPrice,
        cancelReason: "고객 요청",
      });
      expect(await OrderModel.findById(order._id).lean()).toMatchObject({
        orderStatus: "CANCELLED",
        cancelReason: "고객 요청",
      });
      expect(
        (await ProductModel.findById(savedProduct._id).lean())?.salesCount,
      ).toBe(0);
    });

    it("발행완료(COMPLETED)된 주문을 환불해도 salesCount가 차감된다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );
      await syncPayment(order.merchantUid);
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { orderStatus: "COMPLETED" } },
      );

      const cancelledAt = new Date().toISOString();
      getPaymentMock.mockResolvedValue({
        status: "CANCELLED",
        id: order.merchantUid,
        transactionId: "txn_1",
        cancelledAt,
        amount: { paid: order.finalPrice, cancelled: order.finalPrice },
        cancellations: [
          {
            status: "SUCCEEDED",
            totalAmount: order.finalPrice,
            reason: "고객 요청",
            cancelledAt,
          },
        ],
      });

      await syncPayment(order.merchantUid);

      expect(
        (await ProductModel.findById(savedProduct._id).lean())?.salesCount,
      ).toBe(0);
      expect((await OrderModel.findById(order._id).lean())?.orderStatus).toBe(
        "CANCELLED",
      );
    });

    it("PARTIAL_CANCELLED는 Payment에 취소 합계를 기록하고 Order는 CONFIRMED로 유지한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(2);
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );
      await syncPayment(order.merchantUid);

      const cancelledAt = new Date().toISOString();
      getPaymentMock.mockResolvedValue({
        status: "PARTIAL_CANCELLED",
        id: order.merchantUid,
        transactionId: "txn_1",
        cancelledAt,
        amount: { paid: order.finalPrice, cancelled: 1000 },
        cancellations: [
          {
            status: "SUCCEEDED",
            totalAmount: 1000,
            reason: "부분 환불",
            cancelledAt,
          },
        ],
      });

      await syncPayment(order.merchantUid);

      expect(
        await PaymentModel.findOne({ merchantUid: order.merchantUid }).lean(),
      ).toMatchObject({
        status: "PARTIAL_CANCELLED",
        cancelAmount: 1000,
        cancelReason: "부분 환불",
      });
      expect((await OrderModel.findById(order._id).lean())?.orderStatus).toBe(
        "CONFIRMED",
      );
      expect(
        (await ProductModel.findById(savedProduct._id).lean())?.salesCount,
      ).toBe(2);
    });
  });

  describe("VIRTUAL_ACCOUNT_ISSUED 상태 처리", () => {
    const virtualAccountPayload = (merchantUid: string) => ({
      status: "VIRTUAL_ACCOUNT_ISSUED" as const,
      id: merchantUid,
      transactionId: "txn_va_1",
      channel: { pgProvider: "TOSSPAYMENTS" },
      pgTxId: "pgtid_va_1",
      method: {
        type: "PaymentMethodVirtualAccount" as const,
        bank: "SHINHAN",
        accountNumber: "110-123-456789",
        accountType: "FIXED",
        remitteeName: "타이노트",
        expiredAt: "2026-08-25T14:59:59.000Z",
        issuedAt: "2026-08-19T05:00:00.000Z",
      },
    });

    it("가상계좌 발급을 PENDING Payment로 저장하고 주문에 연결한다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        virtualAccountPayload(order.merchantUid),
      );

      const result = await syncPayment(order.merchantUid);

      expect(result.status).toBe("PENDING");
      const payment = await PaymentModel.findOne({
        merchantUid: order.merchantUid,
      }).lean();
      expect(payment?.status).toBe("PENDING");
      expect(payment?.payMethod).toBe("VIRTUAL_ACCOUNT");
      expect(payment?.methodDetail?.virtualAccount?.accountNumber).toBe(
        "110-123-456789",
      );

      // 주문은 아직 입금 전이라 PENDING 그대로지만, 결제를 참조해 방치 주문과 구분된다.
      const updatedOrder = await OrderModel.findById(order._id).lean();
      expect(updatedOrder?.orderStatus).toBe("PENDING");
      assert.exists(payment);
      expect(updatedOrder?.paymentId?.toString()).toBe(payment._id.toString());
    });

    it("같은 발급 webhook이 재전송돼도 Payment는 하나만 유지된다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue(
        virtualAccountPayload(order.merchantUid),
      );

      await syncPayment(order.merchantUid);
      await syncPayment(order.merchantUid);

      expect(
        await PaymentModel.countDocuments({ merchantUid: order.merchantUid }),
      ).toBe(1);
    });
  });

  describe("그 외 상태 처리", () => {
    it("주문을 찾을 수 없으면 AppError(NOT_FOUND)를 던진다", async () => {
      getPaymentMock.mockResolvedValue({ status: "READY" });

      await expect(
        syncPayment("존재하지-않는-merchantUid"),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it("PAID/FAILED가 아니면 매핑된 상태로 결제 대기를 리턴한다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        status: "READY",
        id: order.merchantUid,
      });

      const result = await syncPayment(order.merchantUid);

      expect(result).toEqual({ success: false, status: "PENDING" });
    });

    it("알 수 없는 상태 문자열이면 EXTERNAL_SERVICE 에러가 전파된다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        status: "ALIEN_STATUS",
        id: order.merchantUid,
      });

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "EXTERNAL_SERVICE",
      });
    });

    it("상태값이 문자열이 아니면 EXTERNAL_SERVICE 에러가 전파된다", async () => {
      const { order } = await setupProductAndOrder(1);
      getPaymentMock.mockResolvedValue({
        status: 12345,
        id: order.merchantUid,
      });

      await expect(syncPayment(order.merchantUid)).rejects.toMatchObject({
        code: "EXTERNAL_SERVICE",
      });
    });

    it("PortOne SDK 자체 오류면 AppError(EXTERNAL_SERVICE)로 감싼다", async () => {
      const { order } = await setupProductAndOrder(1);
      // 실제 PortOneError는 abstract class라 직접 new할 수 없다 — 이 파일에서는
      // @portone/server-sdk 전체를 mock했으므로(위 vi.mock) concrete 클래스로
      // 대체됐지만, import 시점의 타입은 실제 .d.ts(abstract) 기준이라 캐스팅한다.
      const PortOneErrorCtor = PortOneError as unknown as new (
        message: string,
      ) => Error;
      getPaymentMock.mockRejectedValue(
        new PortOneErrorCtor("포트원 서버 오류"),
      );

      const error = await syncPayment(order.merchantUid).catch((e) => e);

      expect(error).toMatchObject({ code: "EXTERNAL_SERVICE" });
      // RestError가 아닌 PortOneError는 type을 알 수 없다 — UNKNOWN 폴백.
      expect(error.message).toContain("type=UNKNOWN");
      expect(error.message).toContain(order.merchantUid);
    });

    it("RestError(UNAUTHORIZED, message 없음)면 type과 merchantUid가 로그에 남고 빈 message는 폴백 문구로 대체된다", async () => {
      const { order } = await setupProductAndOrder(1);
      const RestErrorCtor = RestError as unknown as new (data: {
        type: string;
        message?: string;
      }) => Error;
      getPaymentMock.mockRejectedValue(
        new RestErrorCtor({ type: "UNAUTHORIZED" }),
      );

      const error = await syncPayment(order.merchantUid).catch((e) => e);

      expect(error).toMatchObject({ code: "EXTERNAL_SERVICE" });
      expect(error.message).toContain("type=UNAUTHORIZED");
      expect(error.message).toContain(order.merchantUid);
      expect(error.message).toContain("(SDK 메시지 없음)");
    });

    it("RestError(PAYMENT_NOT_FOUND, message 있음)면 SDK 원문 메시지가 그대로 남는다", async () => {
      const { order } = await setupProductAndOrder(1);
      const RestErrorCtor = RestError as unknown as new (data: {
        type: string;
        message?: string;
      }) => Error;
      getPaymentMock.mockRejectedValue(
        new RestErrorCtor({
          type: "PAYMENT_NOT_FOUND",
          message: "결제 건을 찾을 수 없습니다",
        }),
      );

      const error = await syncPayment(order.merchantUid).catch((e) => e);

      expect(error).toMatchObject({ code: "EXTERNAL_SERVICE" });
      expect(error.message).toContain("type=PAYMENT_NOT_FOUND");
      expect(error.message).toContain("결제 건을 찾을 수 없습니다");
      expect(error.message).not.toContain("(SDK 메시지 없음)");
    });
  });

  describe("completePayment", () => {
    it("본인 소유 주문이면 PG 상태를 동기화하고 결과를 리턴한다", async () => {
      const { savedProduct, order } = await setupProductAndOrder(1);
      authState.userId = order.userId.toString();
      getPaymentMock.mockResolvedValue(
        paidPayload(
          order.merchantUid,
          savedProduct._id.toString(),
          order.finalPrice,
        ),
      );

      const status = await completePayment(order.merchantUid);

      expect(status).toBe("PAID");
    });

    it("다른 유저의 merchantUid로 호출하면 FORBIDDEN을 던지고 PortOne을 조회하지 않는다", async () => {
      const { order } = await setupProductAndOrder(1);
      authState.userId = new mongoose.Types.ObjectId().toString();

      await expect(completePayment(order.merchantUid)).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
      expect(getPaymentMock).not.toHaveBeenCalled();
    });

    it("존재하지 않는 merchantUid면 NOT_FOUND를 던진다", async () => {
      authState.userId = new mongoose.Types.ObjectId().toString();

      await expect(
        completePayment("no-such-merchant-uid"),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(getPaymentMock).not.toHaveBeenCalled();
    });
  });
});
