import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "@/domain/error";

vi.mock("@/server/data/auth", () => ({ getAuth: vi.fn() }));
vi.mock("@/server/data/order", () => ({
  createOrder: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

import { getAuth } from "@/server/data/auth";
import { createOrder } from "@/server/data/order";
import { redirect } from "next/navigation";
import { createOrderAction } from "./create-order-action";

const buildFormData = (overrides: Record<string, string> = {}): FormData => {
  const defaults: Record<string, string> = {
    buyerName: "홍길동",
    buyerEmail: "hong@example.com",
    buyerPhone: "010-1234-5678",
    payMethod: "CARD",
    productCategory: "invitation",
    productId: "507f1f77bcf86cd799439011",
    productTitle: "모바일 청첩장",
    productThumbnail: "https://example.com/thumb.jpg",
    originalPrice: "10000",
    discountedPrice: "9000",
    productQuantity: "1",
  };
  const formData = new FormData();
  Object.entries({ ...defaults, ...overrides }).forEach(([key, value]) => {
    formData.set(key, value);
  });
  return formData;
};

const buildOrder = (): Awaited<ReturnType<typeof createOrder>> => ({
  merchantUid: "ORDER-1",
  finalPrice: 9000,
  payMethod: "CARD",
  buyerName: "홍길동",
  buyerEmail: "hong@example.com",
  buyerPhone: "010-1234-5678",
  title: "모바일 청첩장",
  productType: "digital",
  userId: "507f1f77bcf86cd799439099",
  productId: "507f1f77bcf86cd799439011",
});

describe("createOrderAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAuth).mockResolvedValue({
      userId: "user-1",
      email: "hong@example.com",
      role: "USER",
    });
  });

  it("로그인하지 않았으면 상품 ID를 남긴 로그인 페이지로 redirect하고 주문을 생성하지 않는다", async () => {
    vi.mocked(getAuth).mockResolvedValue(null);

    await expect(createOrderAction(null, buildFormData())).rejects.toThrow(
      "NEXT_REDIRECT",
    );

    expect(redirect).toHaveBeenCalledWith(
      "/login?productId=507f1f77bcf86cd799439011",
    );
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("입력값이 유효하지 않으면 VALIDATION 오류를 반환하고 서비스를 호출하지 않는다", async () => {
    const result = await createOrderAction(
      null,
      buildFormData({ buyerEmail: "invalid-email" }),
    );

    expect(result).toEqual({
      success: false,
      error: {
        status: 400,
        message: "입력값을 확인해주세요.",
        errors: expect.objectContaining({
          buyerEmail: expect.any(Array),
        }),
      },
    });
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("배송 정보 칸이 비어 있으면 VALIDATION 오류를 반환하고 서비스를 호출하지 않는다", async () => {
    const result = await createOrderAction(
      null,
      buildFormData({
        productCategory: "favor",
        shippingReceiver: "",
        shippingPhone: "",
        ship_address: "",
        ship_address_detail: "",
      }),
    );

    expect(result).toMatchObject({
      success: false,
      error: { status: 400 },
    });
    expect(createOrder).not.toHaveBeenCalled();
  });

  it("배송 정보 칸이 없으면 배송 정보 없이도 통과해 정규화한 입력을 서비스에 전달한다", async () => {
    vi.mocked(createOrder).mockResolvedValue(buildOrder());

    await createOrderAction(null, buildFormData());

    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        buyerName: "홍길동",
        buyerEmail: "hong@example.com",
        buyerPhone: "010-1234-5678",
        payMethod: "CARD",
        shipping: undefined,
        product: expect.objectContaining({
          productId: "507f1f77bcf86cd799439011",
          category: "invitation",
          quantity: 1,
        }),
      }),
    );
  });

  it("실물 상품에 배송 정보를 채우면 shipping을 그대로 서비스에 전달한다", async () => {
    vi.mocked(createOrder).mockResolvedValue(buildOrder());

    await createOrderAction(
      null,
      buildFormData({
        productCategory: "favor",
        shippingReceiver: "홍길동",
        shippingPhone: "010-1234-5678",
        ship_address: "서울시 강남구",
        ship_address_detail: "101동 101호",
      }),
    );

    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        shipping: {
          receiver: "홍길동",
          phone: "010-1234-5678",
          address: "서울시 강남구",
          addressDetail: "101동 101호",
        },
      }),
    );
  });

  it("브라우저가 보낸 상품 종류는 쓰지 않고 서비스에도 전달하지 않는다", async () => {
    vi.mocked(createOrder).mockResolvedValue(buildOrder());

    await createOrderAction(
      null,
      buildFormData({
        productType: "digital",
        productCategory: "favor",
        shippingReceiver: "홍길동",
        shippingPhone: "010-1234-5678",
        ship_address: "서울시 강남구",
        ship_address_detail: "101동 101호",
      }),
    );

    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        shipping: expect.objectContaining({ receiver: "홍길동" }),
        product: expect.not.objectContaining({
          productType: expect.anything(),
        }),
      }),
    );
  });

  it.each([
    {
      label: "옵션이 담긴",
      selectedFeatures: JSON.stringify([
        { featureId: "f-1", code: "GUESTBOOK", label: "방명록", price: 5000 },
      ]),
    },
    { label: "JSON이 아닌 값이 담긴", selectedFeatures: "feature-1" },
    { label: "빈 문자열이 담긴", selectedFeatures: "" },
  ])(
    "$label 이전 화면의 요청이면 다시 주문하라고 안내하고 주문을 생성하지 않는다",
    async ({ selectedFeatures }) => {
      const result = await createOrderAction(
        null,
        buildFormData({ selectedFeatures }),
      );

      expect(result).toEqual({
        success: false,
        error: {
          status: 400,
          message:
            "선택할 수 없는 옵션입니다. 상품 페이지에서 다시 주문해주세요.",
        },
      });
      expect(createOrder).not.toHaveBeenCalled();
    },
  );

  it.each([
    { label: "옵션 필드가 없는", fields: {} },
    { label: "옵션이 빈 배열인", fields: { selectedFeatures: "[]" } },
  ])(
    "$label 요청이면 옵션 없이 주문을 생성한다",
    async ({ fields }: { fields: Record<string, string> }) => {
      vi.mocked(createOrder).mockResolvedValue(buildOrder());

      const result = await createOrderAction(null, buildFormData(fields));

      expect(result.success).toBe(true);
      expect(createOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          product: expect.not.objectContaining({
            selectedFeatures: expect.anything(),
          }),
        }),
      );
    },
  );

  it("정상 입력이면 서비스 결과를 반환 계약으로 변환한다", async () => {
    vi.mocked(createOrder).mockResolvedValue(buildOrder());

    const result = await createOrderAction(null, buildFormData());

    expect(result).toEqual({
      success: true,
      data: {
        merchantUid: "ORDER-1",
        finalPrice: 9000,
        payMethod: "CARD",
        buyerName: "홍길동",
        buyerEmail: "hong@example.com",
        buyerPhone: "010-1234-5678",
        title: "모바일 청첩장",
        productType: "digital",
        userId: "507f1f77bcf86cd799439099",
        productId: "507f1f77bcf86cd799439011",
        message: "주문이 성공적으로 생성되었습니다. 결제를 진행해주세요.",
      },
    });
  });

  it("서비스가 AppError를 던지면 실패 응답으로 변환한다", async () => {
    vi.mocked(createOrder).mockRejectedValue(
      new AppError("NOT_FOUND", "상품을 찾을 수 없습니다."),
    );

    const result = await createOrderAction(null, buildFormData());

    expect(result).toEqual({
      success: false,
      error: {
        status: 404,
        message: "상품을 찾을 수 없습니다.",
        errors: undefined,
      },
    });
  });
});
