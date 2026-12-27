import "server-only";
import {
  assert,
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  afterAll,
  vi,
} from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { buildPremiumFeatureDocumentInput } from "@test/support/factories/premium-feature";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { insertProduct } from "@test/support/setup/seed-product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { EXPIRED_ORDER_BATCH_LIMIT } from "@/domain/order";
import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import type { SelectedFeatureInput } from "@/domain/schemas/order";
import type { FeatureDocument } from "@/server/db/feature";
import { FeatureModel } from "@/server/db/feature";
import { MobileInvitationModel } from "@/server/db/mobile-invitation";
import { OrderModel, type OrderDocument } from "@/server/db/order";
import { PaymentModel } from "@/server/db/payment";
import { ProductModel } from "@/server/db/product";
import { ReviewModel } from "@/server/db/review";
import type * as AuthModule from "@/server/data/auth";
import {
  createOrder,
  findOrderByMerchantUid,
  getOwnedOrderDetail,
  listOrdersForUser,
  listAdminOrders,
  cancelPendingOrder,
  listExpiredAwaitingMobileInvitationOrders,
  listExpiredAwaitingMobileInvitationOrdersForAllUsers,
  listExpiredPendingOrdersForAllUsers,
} from "@/server/data/order";
import { getCookie } from "@/server/data/cookie";
import { encrypt } from "@/server/data/jwt/encrypt";
import { UserModel } from "@/server/db/user";
import { buildUserDocumentInput } from "@test/support/factories/user";

// requireAdmin은 대체하지 않는다. 세션 입력(쿠키)만 제공한다.
vi.mock("@/server/data/cookie", () => ({ getCookie: vi.fn() }));

// 세션 조회만 대체한다 — 쿠키/JWT는 이 파일의 검증 대상이 아니고, 나머지 auth 구현은
// 그대로 둔다(partial mock).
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

// input.userId로 로그인한 상태에서 실제 공개 함수로 주문을 만들고 저장된 문서를 돌려준다.
const createOrderAs = async ({
  userId,
  ...input
}: ReturnType<typeof buildOrderInput>) => {
  const previousUserId = authState.userId;
  authState.userId = userId;
  try {
    const { merchantUid } = await createOrder(input);
    return await OrderModel.findOne({ merchantUid })
      .lean<OrderDocument>()
      .orFail();
  } finally {
    authState.userId = previousUserId;
  }
};

describe("order", () => {
  // REQ-5가 주문 생성 시 Product를 실제로 재조회해 수량을 검증하므로, 이 파일의
  // 기존 테스트(REQ-5와 무관하게 order 자체 로직만 보는 테스트)들도 이제 실존하는
  // Product가 있어야 통과한다 — minQuantity:1/maxQuantity:0(무제한)으로 만들어
  // 어떤 quantity를 넣어도 REQ-5 검증에 걸리지 않게 한다.
  let defaultProductId: string;

  beforeEach(async () => {
    await dbConnect();
    await clearCollections();

    const productInput = buildProductInput({
      title: "기본 주문 대상 상품",
      minQuantity: 1,
      maxQuantity: 0,
    });
    await insertProduct(productInput);
    const savedProduct = await ProductModel.findOne({
      title: productInput.title,
    })
      .lean()
      .orFail();
    defaultProductId = savedProduct._id.toString();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  // REQ-5와 무관한 기존 테스트들이 쓰는 헬퍼 — productId를 명시적으로 override하지
  // 않으면 beforeEach에서 만든 실존 상품(무제한 수량)을 기본으로 채운다.
  const buildOrderInputForTest = (
    overrides?: Parameters<typeof buildOrderInput>[0],
  ): ReturnType<typeof buildOrderInput> => {
    const input = buildOrderInput(overrides);
    return {
      ...input,
      product: {
        ...input.product,
        productId: overrides?.product?.productId ?? defaultProductId,
      },
    };
  };

  // 실제 상품과 옵션을 만들고, 화면이 보내는 것과 같은 주문 입력을 돌려준다.
  // discountedPrice를 넘기면 요청에 실리는 판매가만 바뀐다.
  const buildPricedOrderInput = async ({
    price,
    quantity = 1,
    features = [],
    requestedFeatureOverrides,
    discountedPrice = price,
    ...productOverrides
  }: {
    price: number;
    quantity?: number;
    features?: FeatureDocument[];
    requestedFeatureOverrides?: Partial<SelectedFeatureInput>;
    discountedPrice?: number;
  } & Parameters<typeof buildProductInput>[0]) => {
    const productInput = buildProductInput({
      title: "가격 확인용 상품",
      price,
      isPremium: features.length > 0,
      featureIds: features.map((feature) => feature._id.toString()),
      ...productOverrides,
    });
    await insertProduct(productInput);
    const product = await ProductModel.findOne({
      title: productInput.title,
    })
      .lean()
      .orFail();

    return buildOrderInput({
      product: {
        productId: product._id.toString(),
        title: productInput.title,
        productType: product.productType,
        category: productInput.category,
        thumbnail: productInput.thumbnail,
        pricing: { originalPrice: price, discountedPrice },
        quantity,
        selectedFeatures: features.map((feature) => ({
          featureId: feature._id.toString(),
          code: feature.code,
          label: feature.label,
          price: feature.additionalPrice,
          ...requestedFeatureOverrides,
        })),
      },
    });
  };

  describe("createOrder", () => {
    it("청첩장 참조 없이 주문을 생성한다", async () => {
      const { userId, ...input } = buildOrderInputForTest();
      authState.userId = userId;

      const result = await createOrder(input);

      const saved = await OrderModel.findOne().lean().orFail();
      // DB 문서 대신 결제를 이어 가는 데 필요한 값만 돌려준다.
      expect(result).toStrictEqual({
        merchantUid: saved.merchantUid,
        finalPrice: 9900,
        payMethod: "CARD",
        buyerName: "김철수",
        buyerEmail: "buyer@example.com",
        buyerPhone: "010-1234-5678",
        title: "봄맞이 청첩장",
        userId,
        productId: defaultProductId,
      });
    });

    // ── REQ-5: 클라이언트가 보낸 quantity를 신뢰하지 않고 Product를 재조회해 범위를 검증한다 ──
    describe("REQ-5 수량 범위 검증", () => {
      it("minQuantity 미만이면 VALIDATION을 던지고 주문이 생성되지 않는다", async () => {
        const productInput = buildProductInput({
          minQuantity: 3,
          maxQuantity: 10,
        });
        await insertProduct(productInput);
        const product = await ProductModel.findOne({
          title: productInput.title,
        })
          .lean()
          .orFail();

        const input = buildOrderInput({
          product: {
            productId: product._id.toString(),
            title: productInput.title,
            productType: product.productType,
            category: productInput.category,
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 2,
            selectedFeatures: [],
          },
        });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message: "이 상품은 최소 3개부터 주문할 수 있습니다.",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });

      it("maxQuantity 초과면 VALIDATION을 던진다", async () => {
        const productInput = buildProductInput({
          minQuantity: 1,
          maxQuantity: 5,
        });
        await insertProduct(productInput);
        const product = await ProductModel.findOne({
          title: productInput.title,
        })
          .lean()
          .orFail();

        const input = buildOrderInput({
          product: {
            productId: product._id.toString(),
            title: productInput.title,
            productType: product.productType,
            category: productInput.category,
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 6,
            selectedFeatures: [],
          },
        });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message: "이 상품은 최대 5개까지 주문할 수 있습니다.",
        });
      });

      it("maxQuantity===0(무제한)이면 상한 검증을 스킵한다", async () => {
        const productInput = buildProductInput({
          minQuantity: 1,
          maxQuantity: 0,
        });
        await insertProduct(productInput);
        const product = await ProductModel.findOne({
          title: productInput.title,
        })
          .lean()
          .orFail();

        const input = buildOrderInput({
          product: {
            productId: product._id.toString(),
            title: productInput.title,
            productType: product.productType,
            category: productInput.category,
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 999,
            selectedFeatures: [],
          },
        });

        const result = await createOrderAs(input);

        expect(result.product.quantity).toBe(999);
      });

      it("범위 안 quantity면 정상 생성된다", async () => {
        const productInput = buildProductInput({
          minQuantity: 2,
          maxQuantity: 10,
        });
        await insertProduct(productInput);
        const product = await ProductModel.findOne({
          title: productInput.title,
        })
          .lean()
          .orFail();

        const input = buildOrderInput({
          product: {
            productId: product._id.toString(),
            title: productInput.title,
            productType: product.productType,
            category: productInput.category,
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 5,
            selectedFeatures: [],
          },
        });

        const result = await createOrderAs(input);

        expect(result.product.quantity).toBe(5);
      });

      it("대상 상품이 없으면(삭제됨 포함) NOT_FOUND를 던진다", async () => {
        const missingProductId = new mongoose.Types.ObjectId().toString();
        const input = buildOrderInput({
          product: {
            productId: missingProductId,
            title: "존재하지 않는 상품",
            productType: "digital",
            category: MOBILE_INVITATION_CATEGORY,
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 1,
            selectedFeatures: [],
          },
        });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "NOT_FOUND",
        });
      });
    });

    describe("배송 정보 필수 여부", () => {
      const buildPhysicalProductId = async () => {
        const productInput = buildProductInput({
          category: "favor",
          subCategory: "candle",
          minQuantity: 1,
          maxQuantity: 0,
        });
        await insertProduct(productInput);
        const product = await ProductModel.findOne({
          title: productInput.title,
        })
          .lean()
          .orFail();
        return product._id.toString();
      };

      it("실물 상품인데 배송 정보가 없으면 VALIDATION을 던지고 주문이 생성되지 않는다", async () => {
        const productId = await buildPhysicalProductId();
        const input = buildOrderInput({
          product: {
            productId,
            title: "답례품 캔들",
            productType: "physical",
            category: "favor",
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 1,
            selectedFeatures: [],
          },
        });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message: "배송 정보를 입력해주세요.",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });

      it.each([
        { label: "받는 분", field: "receiver" },
        { label: "연락처", field: "phone" },
        { label: "주소", field: "address" },
        { label: "상세 주소", field: "addressDetail" },
      ])(
        "실물 상품 주문에서 $label 하나만 비어도 VALIDATION을 던진다",
        async ({ field }) => {
          const productId = await buildPhysicalProductId();
          const input = buildOrderInput({
            product: {
              productId,
              title: "답례품 캔들",
              productType: "physical",
              category: "favor",
              thumbnail: "https://example.com/thumbnail.jpg",
              pricing: { originalPrice: 9900, discountedPrice: 9900 },
              quantity: 1,
              selectedFeatures: [],
            },
            shipping: {
              receiver: "홍길동",
              phone: "010-1234-5678",
              address: "서울시 강남구",
              addressDetail: "101동 202호",
              [field]: "",
            },
          });

          await expect(createOrderAs(input)).rejects.toMatchObject({
            code: "VALIDATION",
            message: "배송 정보를 입력해주세요.",
          });
          expect(await OrderModel.countDocuments({})).toBe(0);
        },
      );

      it("실물 상품 + 배송 정보를 채우면 order.shipping/product.productType이 저장된다", async () => {
        const productId = await buildPhysicalProductId();
        const input = buildOrderInput({
          product: {
            productId,
            title: "답례품 캔들",
            productType: "physical",
            category: "favor",
            thumbnail: "https://example.com/thumbnail.jpg",
            pricing: { originalPrice: 9900, discountedPrice: 9900 },
            quantity: 1,
            selectedFeatures: [],
          },
          shipping: {
            receiver: "홍길동",
            phone: "010-1234-5678",
            address: "서울시 강남구",
            addressDetail: "101동 202호",
          },
        });

        const result = await createOrderAs(input);

        expect(result.product.productType).toBe("physical");
        expect(result.product.category).toBe("favor");
        expect(result.shipping).toMatchObject({
          receiver: "홍길동",
          phone: "010-1234-5678",
          address: "서울시 강남구",
          addressDetail: "101동 202호",
        });
      });

      it("디지털 상품은 배송 정보 없이도 정상 생성된다(기존 동작 유지)", async () => {
        const input = buildOrderInputForTest();

        const result = await createOrderAs(input);

        expect(result.product.productType).toBe("digital");
        expect(result.product.category).toBe(MOBILE_INVITATION_CATEGORY);
        expect(result.shipping).toBeUndefined();
      });
    });

    describe("finalPrice 계산", () => {
      it("할인 없으면 상품가*수량 + 옵션가 합산이 finalPrice다", async () => {
        const feature = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({ additionalPrice: 500 }),
        );
        const input = await buildPricedOrderInput({
          price: 10000,
          quantity: 2,
          features: [feature],
        });

        const result = await createOrderAs(input);

        expect(result.finalPrice).toBe(20500);
      });

      it("discountRate를 소계에 적용한다", async () => {
        const input = await buildPricedOrderInput({ price: 10000 });

        const result = await createOrderAs({
          ...input,
          discountRate: 0.1,
        });

        expect(result.finalPrice).toBe(9000);
      });

      it("discountRate 적용 후 discountAmount를 추가 차감한다", async () => {
        const input = await buildPricedOrderInput({ price: 10000 });

        const result = await createOrderAs({
          ...input,
          discountRate: 0.1,
          discountAmount: 500,
        });

        expect(result.finalPrice).toBe(8500);
      });

      it("계산 결과가 음수면 0으로 방지한다", async () => {
        const input = await buildPricedOrderInput({ price: 1000 });

        const result = await createOrderAs({
          ...input,
          discountAmount: 999999,
        });

        expect(result.finalPrice).toBe(0);
      });

      it("소수점 결과는 내림한다", async () => {
        const input = await buildPricedOrderInput({ price: 990 });

        const result = await createOrderAs({
          ...input,
          discountRate: 0.15,
        });

        // 990 × 0.85 = 841.5
        expect(result.finalPrice).toBe(841);
      });

      it("할인율을 적용해도 소수 계산 오차로 1원이 줄지 않는다", async () => {
        const input = await buildPricedOrderInput({ price: 10000 });

        const result = await createOrderAs({
          ...input,
          discountRate: 0.8,
        });

        expect(result.finalPrice).toBe(2000);
      });
    });

    describe("서버 기준 상품 정보", () => {
      it.each([
        { label: "품절", status: "soldOut" },
        { label: "비활성", status: "inactive" },
      ] as const)("$label 상품이면 주문을 거부한다", async ({ status }) => {
        const input = await buildPricedOrderInput({ price: 10000, status });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message: "현재 판매하지 않는 상품입니다.",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });

      it("상품에 걸린 할인을 적용한 가격으로 주문을 저장한다", async () => {
        const input = await buildPricedOrderInput({
          price: 10000,
          discount: { discountType: "amount", value: 3000 },
          discountedPrice: 7000,
        });

        const result = await createOrderAs(input);

        const saved = await OrderModel.findById(result._id).lean();
        expect(saved?.finalPrice).toBe(7000);
        expect(saved?.product.pricing).toEqual({
          originalPrice: 10000,
          discountedPrice: 7000,
        });
      });

      it.each([
        { label: "1원 적으면", discountedPrice: 9999 },
        { label: "1원 많으면", discountedPrice: 10001 },
      ])(
        "요청한 상품 가격이 실제 가격보다 $label 주문을 거부한다",
        async ({ discountedPrice }) => {
          const input = await buildPricedOrderInput({
            price: 10000,
            discountedPrice,
          });

          await expect(createOrderAs(input)).rejects.toMatchObject({
            code: "VALIDATION",
            message:
              "상품 가격이 변경되었습니다. 상품 페이지에서 다시 주문해주세요.",
          });
          expect(await OrderModel.countDocuments({})).toBe(0);
        },
      );

      it("요청한 정가와 상관없이 실제 정가를 저장한다", async () => {
        const input = await buildPricedOrderInput({ price: 10000 });
        input.product.pricing.originalPrice = 99999;

        const result = await createOrderAs(input);

        expect(result.product.pricing.originalPrice).toBe(10000);
      });

      it("요청한 옵션 가격이 실제 가격과 다르면 주문을 거부한다", async () => {
        const feature = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({ additionalPrice: 3000 }),
        );
        const input = await buildPricedOrderInput({
          price: 10000,
          features: [feature],
          requestedFeatureOverrides: { price: 2999 },
        });

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });

      it("상품에 연결되지 않은 옵션이면 주문을 거부한다", async () => {
        const feature = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({ additionalPrice: 3000 }),
        );
        const input = await buildPricedOrderInput({
          price: 10000,
          features: [feature],
        });
        await ProductModel.updateOne(
          { _id: input.product.productId },
          { $set: { featureIds: [] } },
        );

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message:
            "선택할 수 없는 옵션입니다. 상품 페이지에서 다시 주문해주세요.",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });

      it("요청한 옵션 코드와 이름 대신 실제 옵션 정보를 저장한다", async () => {
        const feature = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({
            code: "BASIC",
            label: "기본 옵션",
            additionalPrice: 500,
          }),
        );
        const input = await buildPricedOrderInput({
          price: 10000,
          features: [feature],
          requestedFeatureOverrides: { code: "EXPENSIVE", label: "비싼 옵션" },
        });

        const result = await createOrderAs(input);

        expect(result.product.selectedFeatures[0]).toMatchObject({
          code: "BASIC",
          label: "기본 옵션",
          price: 500,
        });
      });

      it("실물 상품을 디지털 상품으로 요청해도 배송 정보를 요구한다", async () => {
        const input = await buildPricedOrderInput({
          price: 10000,
          category: "favor",
          subCategory: "candle",
        });
        input.product.productType = "digital";
        input.product.category = MOBILE_INVITATION_CATEGORY;

        await expect(createOrderAs(input)).rejects.toMatchObject({
          code: "VALIDATION",
          message: "배송 정보를 입력해주세요.",
        });
        expect(await OrderModel.countDocuments({})).toBe(0);
      });
    });
  });

  describe("listExpiredAwaitingMobileInvitationOrders", () => {
    it("CONFIRMED + MobileInvitation 없음 + 7일 초과면 조회된다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const created = await createOrderAs(buildOrderInputForTest({ userId }));
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: created._id },
        { orderStatus: "CONFIRMED", confirmedAt: eightDaysAgo },
      );

      const result = await listExpiredAwaitingMobileInvitationOrders(userId);

      expect(result.map((o) => o._id.toString())).toEqual([
        created._id.toString(),
      ]);
    });

    it("다른 유저의 만료 주문은 조회되지 않는다", async () => {
      const otherUserId = new mongoose.Types.ObjectId().toString();
      const created = await createOrderAs(
        buildOrderInputForTest({ userId: otherUserId }),
      );
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: created._id },
        { orderStatus: "CONFIRMED", confirmedAt: eightDaysAgo },
      );

      const result = await listExpiredAwaitingMobileInvitationOrders(
        new mongoose.Types.ObjectId().toString(),
      );

      expect(result).toEqual([]);
    });

    it("7일이 안 지났으면 조회되지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const created = await createOrderAs(buildOrderInputForTest({ userId }));
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      await OrderModel.updateOne(
        { _id: created._id },
        { orderStatus: "CONFIRMED", confirmedAt: oneDayAgo },
      );

      const result = await listExpiredAwaitingMobileInvitationOrders(userId);

      expect(result).toEqual([]);
    });

    it("MobileInvitation이 이미 있으면 조회되지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const created = await createOrderAs(buildOrderInputForTest({ userId }));
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: created._id },
        { orderStatus: "CONFIRMED", confirmedAt: eightDaysAgo },
      );
      await MobileInvitationModel.create({
        publicKey: "existing-invitation-key",
        userId: new mongoose.Types.ObjectId(userId),
        orderId: created._id,
        productId: created.product.productId,
        status: "draft",
        groom: { name: "신랑", phone: "010-1111-2222" },
        bride: { name: "신부", phone: "010-3333-4444" },
        weddingDate: new Date("2026-12-25T13:00:00"),
        venue: "예식장",
        address: "서울시 강남구",
        addressDetail: "3층",
        guestbookEnabled: true,
        thumbnailImages: [],
        galleryImages: [],
      });

      const result = await listExpiredAwaitingMobileInvitationOrders(userId);

      expect(result).toEqual([]);
    });

    it("CONFIRMED가 아니면(PENDING/CANCELLED 등) 조회되지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const created = await createOrderAs(buildOrderInputForTest({ userId }));
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: created._id },
        { confirmedAt: eightDaysAgo },
      );

      const result = await listExpiredAwaitingMobileInvitationOrders(userId);

      expect(result).toEqual([]);
    });
  });

  // EXPIRED_ORDER_BATCH_LIMIT(상수 리터럴) 자체를 검증하는 케이스는 두 describe 다
  // 만들지 않는다 — 51건 생성 비용이 크고(integration은 파일 순차 실행), 아래 정렬
  // 케이스가 "상한이 걸렸을 때 어떤 게 남는지"라는 실질 계약을 이미 지킨다.
  describe("listExpiredAwaitingMobileInvitationOrdersForAllUsers", () => {
    const confirmExpired = async (orderId: mongoose.Types.ObjectId) => {
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: orderId },
        { orderStatus: "CONFIRMED", confirmedAt: eightDaysAgo },
      );
    };

    it("서로 다른 두 유저의 만료 주문이 한 번의 조회로 함께 반환된다", async () => {
      const orderA = await createOrderAs(buildOrderInputForTest());
      const orderB = await createOrderAs(buildOrderInputForTest());
      await confirmExpired(orderA._id);
      await confirmExpired(orderB._id);

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result.map((o) => o._id.toString()).sort()).toEqual(
        [orderA._id.toString(), orderB._id.toString()].sort(),
      );
    });

    it("MobileInvitation이 있는 주문은 소유자와 무관하게 제외된다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      await confirmExpired(order._id);
      await MobileInvitationModel.create({
        publicKey: "existing-invitation-key",
        userId: new mongoose.Types.ObjectId(order.userId),
        orderId: order._id,
        productId: order.product.productId,
        status: "draft",
        groom: { name: "신랑", phone: "010-1111-2222" },
        bride: { name: "신부", phone: "010-3333-4444" },
        weddingDate: new Date("2026-12-25T13:00:00"),
        venue: "예식장",
        address: "서울시 강남구",
        addressDetail: "3층",
        guestbookEnabled: true,
        thumbnailImages: [],
        galleryImages: [],
      });

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result).toEqual([]);
    });

    it("유저 A의 MobileInvitation이 유저 B의 만료 주문 조회를 방해하지 않는다", async () => {
      const orderWithMobileInvitation = await createOrderAs(
        buildOrderInputForTest(),
      );
      const orderWithoutMobileInvitation = await createOrderAs(
        buildOrderInputForTest(),
      );
      await confirmExpired(orderWithMobileInvitation._id);
      await confirmExpired(orderWithoutMobileInvitation._id);
      await MobileInvitationModel.create({
        publicKey: "other-user-invitation-key",
        userId: new mongoose.Types.ObjectId(orderWithMobileInvitation.userId),
        orderId: orderWithMobileInvitation._id,
        productId: orderWithMobileInvitation.product.productId,
        status: "draft",
        groom: { name: "신랑", phone: "010-1111-2222" },
        bride: { name: "신부", phone: "010-3333-4444" },
        weddingDate: new Date("2026-12-25T13:00:00"),
        venue: "예식장",
        address: "서울시 강남구",
        addressDetail: "3층",
        guestbookEnabled: true,
        thumbnailImages: [],
        galleryImages: [],
      });

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result.map((o) => o._id.toString())).toEqual([
        orderWithoutMobileInvitation._id.toString(),
      ]);
    });

    it("confirmedAt이 7일 이내면 제외된다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      await OrderModel.updateOne(
        { _id: order._id },
        { orderStatus: "CONFIRMED", confirmedAt: oneDayAgo },
      );

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result).toEqual([]);
    });

    it("CONFIRMED가 아니면 제외된다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: order._id },
        { confirmedAt: eightDaysAgo },
      );

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result).toEqual([]);
    });

    it("후보가 없으면 MobileInvitation 조회 없이 빈 배열을 반환한다", async () => {
      const findSpy = vi.spyOn(MobileInvitationModel, "find");

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result).toEqual([]);
      expect(findSpy).not.toHaveBeenCalled();

      findSpy.mockRestore();
    });

    // 회귀 테스트 — LIMIT을 MobileInvitation 제외 필터보다 먼저 적용하면, draft 초대장이
    // 있어(제외 대상) 정렬 순서상 상위를 차지하는 오래된 주문들이 매번 같은 window를
    // 채워 새로 들어온 진짜 미입력 주문을 영원히 못 보는 기아 상태가 된다.
    it("오래된 주문들이 상한을 넘겨 MobileInvitation을 갖고 있어도, 더 최근의 미입력 주문을 놓치지 않는다", async () => {
      const oldestFirst = new Date();
      oldestFirst.setDate(oldestFirst.getDate() - 30);

      for (let i = 0; i < EXPIRED_ORDER_BATCH_LIMIT; i += 1) {
        const order = await createOrderAs(buildOrderInputForTest());
        const confirmedAt = new Date(oldestFirst.getTime() + i * 1000);
        await OrderModel.updateOne(
          { _id: order._id },
          { orderStatus: "CONFIRMED", confirmedAt },
        );
        await MobileInvitationModel.create({
          publicKey: `starvation-guard-${i}`,
          userId: new mongoose.Types.ObjectId(order.userId),
          orderId: order._id,
          productId: order.product.productId,
          status: "draft",
          groom: { name: "신랑", phone: "010-1111-2222" },
          bride: { name: "신부", phone: "010-3333-4444" },
          weddingDate: new Date("2026-12-25T13:00:00"),
          venue: "예식장",
          address: "서울시 강남구",
          addressDetail: "3층",
          guestbookEnabled: true,
          thumbnailImages: [],
          galleryImages: [],
        });
      }

      // 위 EXPIRED_ORDER_BATCH_LIMIT건보다는 최근이지만 여전히 7일 기한은 넘겼고,
      // MobileInvitation이 없는 진짜 취소 후보.
      const trueCandidate = await createOrderAs(buildOrderInputForTest());
      const eightDaysAgo = new Date();
      eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);
      await OrderModel.updateOne(
        { _id: trueCandidate._id },
        { orderStatus: "CONFIRMED", confirmedAt: eightDaysAgo },
      );

      const result =
        await listExpiredAwaitingMobileInvitationOrdersForAllUsers();

      expect(result.map((o) => o._id.toString())).toEqual([
        trueCandidate._id.toString(),
      ]);
    });
  });

  describe("listExpiredPendingOrdersForAllUsers", () => {
    const setCreatedAt = async (
      orderId: mongoose.Types.ObjectId,
      createdAt: Date,
    ) => {
      await OrderModel.updateOne(
        { _id: orderId },
        { $set: { createdAt } },
        { timestamps: false, overwriteImmutable: true },
      );
    };

    it("서로 다른 두 유저의 만료 PENDING 주문이 함께 반환된다", async () => {
      const orderA = await createOrderAs(buildOrderInputForTest());
      const orderB = await createOrderAs(buildOrderInputForTest());
      await setCreatedAt(
        orderA._id,
        new Date(Date.now() - 25 * 60 * 60 * 1000),
      );
      await setCreatedAt(
        orderB._id,
        new Date(Date.now() - 30 * 60 * 60 * 1000),
      );

      const { orders } = await listExpiredPendingOrdersForAllUsers();

      expect(orders.map((o) => o._id.toString()).sort()).toEqual(
        [orderA._id.toString(), orderB._id.toString()].sort(),
      );
    });

    it("paymentId가 있는 주문은 유저와 무관하게 제외된다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { paymentId: new mongoose.Types.ObjectId() } },
      );
      await setCreatedAt(order._id, new Date(Date.now() - 72 * 60 * 60 * 1000));

      const { orders } = await listExpiredPendingOrdersForAllUsers();

      expect(orders).toEqual([]);
    });

    it("payMethod가 VIRTUAL_ACCOUNT면 제외된다", async () => {
      const order = await createOrderAs(
        buildOrderInputForTest({ payMethod: "VIRTUAL_ACCOUNT" }),
      );
      await setCreatedAt(order._id, new Date(Date.now() - 72 * 60 * 60 * 1000));

      const { orders } = await listExpiredPendingOrdersForAllUsers();

      expect(orders).toEqual([]);
    });

    it("createdAt이 24시간 이내면 제외된다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      await setCreatedAt(order._id, new Date(Date.now() - 23 * 60 * 60 * 1000));

      const { orders } = await listExpiredPendingOrdersForAllUsers();

      expect(orders).toEqual([]);
    });

    it("반환된 deadline이 24시간 전 시각이고, 반환된 주문이 전부 그보다 오래됐다", async () => {
      const order = await createOrderAs(buildOrderInputForTest());
      await setCreatedAt(order._id, new Date(Date.now() - 25 * 60 * 60 * 1000));

      const { orders, deadline } = await listExpiredPendingOrdersForAllUsers();

      expect(deadline.getTime()).toBeCloseTo(
        Date.now() - 24 * 60 * 60 * 1000,
        -3,
      );
      orders.forEach((o) => {
        expect(new Date(o.createdAt).getTime()).toBeLessThan(
          deadline.getTime(),
        );
      });
    });

    it("오래된 주문부터 반환된다", async () => {
      const newer = await createOrderAs(buildOrderInputForTest());
      const older = await createOrderAs(buildOrderInputForTest());
      await setCreatedAt(newer._id, new Date(Date.now() - 25 * 60 * 60 * 1000));
      await setCreatedAt(older._id, new Date(Date.now() - 48 * 60 * 60 * 1000));

      const { orders } = await listExpiredPendingOrdersForAllUsers();

      expect(orders.map((o) => o._id.toString())).toEqual([
        older._id.toString(),
        newer._id.toString(),
      ]);
    });
  });

  // 기한을 "넘긴" 주문만 만료다. 정각은 아직 만료가 아니다.
  describe("주문 만료 기한 경계", () => {
    // Date만 고정한다 — MongoDB driver가 쓰는 실제 timer는 그대로 둔다.
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["Date"],
        now: new Date("2026-08-10T12:00:00+09:00"),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      {
        label: "1ms 전",
        confirmedAt: "2026-08-03T12:00:00.001+09:00",
        found: 0,
      },
      { label: "정각", confirmedAt: "2026-08-03T12:00:00.000+09:00", found: 0 },
      {
        label: "1ms 후",
        confirmedAt: "2026-08-03T11:59:59.999+09:00",
        found: 1,
      },
    ])(
      "청첩장 미입력 주문: 결제 7일 $label이면 $found건 조회된다",
      async ({ confirmedAt, found }) => {
        const userId = new mongoose.Types.ObjectId().toString();
        const order = await createOrderAs(buildOrderInputForTest({ userId }));
        await OrderModel.updateOne(
          { _id: order._id },
          { orderStatus: "CONFIRMED", confirmedAt: new Date(confirmedAt) },
        );

        expect(
          await listExpiredAwaitingMobileInvitationOrders(userId),
        ).toHaveLength(found);
        expect(
          await listExpiredAwaitingMobileInvitationOrdersForAllUsers(),
        ).toHaveLength(found);
      },
    );

    it.each([
      { label: "1ms 전", createdAt: "2026-08-09T12:00:00.001+09:00", found: 0 },
      { label: "정각", createdAt: "2026-08-09T12:00:00.000+09:00", found: 0 },
      { label: "1ms 후", createdAt: "2026-08-09T11:59:59.999+09:00", found: 1 },
    ])(
      "미결제 주문: 생성 24시간 $label이면 $found건 조회된다",
      async ({ createdAt, found }) => {
        const order = await createOrderAs(buildOrderInputForTest());
        await OrderModel.collection.updateOne(
          { _id: order._id },
          { $set: { createdAt: new Date(createdAt) } },
        );

        const { orders } = await listExpiredPendingOrdersForAllUsers();

        expect(orders).toHaveLength(found);
      },
    );
  });

  describe("findOrderByMerchantUid", () => {
    it("여러 주문 중 merchantUid가 일치하는 주문을 리턴한다", async () => {
      await createOrderAs(buildOrderInputForTest());
      const target = await createOrderAs(buildOrderInputForTest());
      await createOrderAs(buildOrderInputForTest());

      const result = await findOrderByMerchantUid(target.merchantUid);

      expect(result?._id.toString()).toBe(target._id.toString());
    });

    it("존재하지 않는 merchantUid면 null을 리턴한다", async () => {
      const result = await findOrderByMerchantUid("NOT-EXIST");

      expect(result).toBeNull();
    });
  });

  // createdAt은 timestamps가 자동으로 채우고 mongoose가 immutable로 잠그므로,
  // 순서·만료 검증을 위해 덮어쓰려면 두 보호를 모두 풀어야 한다.
  const setCreatedAt = async (
    orderId: mongoose.Types.ObjectId,
    createdAt: Date,
  ) => {
    await OrderModel.updateOne(
      { _id: orderId },
      { $set: { createdAt } },
      { timestamps: false, overwriteImmutable: true },
    );
  };

  describe("listOrdersForUser", () => {
    it("해당 유저의 주문만 리턴하고 _id를 문자열로 직렬화한다", async () => {
      const userId = "640000000000000000000001";
      const created = await createOrderAs(buildOrderInputForTest({ userId }));
      await createOrderAs(
        buildOrderInputForTest({ userId: "640000000000000000000002" }),
      );

      const result = await listOrdersForUser({ userId });

      expect(result.items).toMatchObject([{ id: created._id.toString() }]);
      // DB의 ObjectId가 남으면 Client Component로 직렬화하지 못한다.
      expect(result.items[0]).not.toHaveProperty("_id");
      expect(result.nextCursor).toBe(null);
    });

    it("리뷰가 작성된 주문은 review 요약을 채우고, 없으면 null이다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const reviewed = await createOrderAs(buildOrderInputForTest({ userId }));
      const notReviewed = await createOrderAs(
        buildOrderInputForTest({ userId }),
      );
      const review = await ReviewModel.create({
        productId: reviewed.product.productId,
        userId,
        orderId: reviewed._id,
        rating: 5,
        content: "만족스러운 상품이었어요.",
        images: [],
      });

      const result = await listOrdersForUser({ userId });

      const byId = new Map(result.items.map((item) => [item.id, item.review]));
      expect(byId.get(reviewed._id.toString())).toEqual({
        id: review._id.toString(),
        rating: 5,
        content: "만족스러운 상품이었어요.",
        images: [],
      });
      expect(byId.get(notReviewed._id.toString())).toBe(null);
    });

    it("상태 필터를 적용한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const pending = await createOrderAs(buildOrderInputForTest({ userId }));
      const confirmed = await createOrderAs(buildOrderInputForTest({ userId }));
      await OrderModel.updateOne(
        { _id: confirmed._id },
        { $set: { orderStatus: "CONFIRMED" } },
      );

      const result = await listOrdersForUser({ userId, status: "PENDING" });

      expect(result.items.map((item) => item.id)).toEqual([
        pending._id.toString(),
      ]);
    });

    it("카테고리 필터는 해당 카테고리 상품의 주문만 남긴다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const favorProductInput = buildProductInput({
        title: "답례품 캔들",
        category: "favor",
        subCategory: "candle",
        minQuantity: 1,
        maxQuantity: 0,
      });
      await insertProduct(favorProductInput);
      const favorProduct = await ProductModel.findOne({
        title: favorProductInput.title,
      })
        .lean()
        .orFail();

      const invitationOrder = await createOrderAs(
        buildOrderInputForTest({ userId }),
      );
      await createOrderAs(
        buildOrderInputForTest({
          userId,
          product: {
            ...buildOrderInput().product,
            productId: favorProduct._id.toString(),
          },
          shipping: {
            receiver: "홍길동",
            phone: "010-1234-5678",
            address: "서울시 강남구",
            addressDetail: "101동 202호",
          },
        }),
      );

      const result = await listOrdersForUser({
        userId,
        category: MOBILE_INVITATION_CATEGORY,
      });

      expect(result.items).toMatchObject([
        {
          id: invitationOrder._id.toString(),
          product: { category: MOBILE_INVITATION_CATEGORY },
        },
      ]);
    });

    it("limit을 넘으면 nextCursor로 다음 페이지가 이어지고 행이 중복되지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      // createdAt이 완전히 같아도 _id tie-breaker로 순서가 갈리는지까지 본다.
      const sameCreatedAt = new Date("2026-08-01T00:00:00.000Z");
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const order = await createOrderAs(buildOrderInputForTest({ userId }));
        await setCreatedAt(order._id, sameCreatedAt);
        created.push(order._id.toString());
      }

      const firstPage = await listOrdersForUser({ userId, limit: 2 });
      expect(firstPage.items).toHaveLength(2);
      assert.exists(firstPage.nextCursor);

      const secondPage = await listOrdersForUser({
        userId,
        limit: 2,
        cursor: firstPage.nextCursor,
      });

      expect(secondPage.items).toHaveLength(1);
      expect(secondPage.nextCursor).toBe(null);

      const paged = [...firstPage.items, ...secondPage.items].map(
        (item) => item.id,
      );
      expect(new Set(paged).size).toBe(3);
      expect(paged.sort()).toEqual([...created].sort());
    });

    it("형식이 깨진 커서는 VALIDATION AppError를 던진다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();

      await expect(
        listOrdersForUser({ userId, cursor: "!!broken!!" }),
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });

    const createOrderWithVirtualAccount = async (
      userId: string,
      status: "PENDING" | "PAID" | "CANCELLED",
    ) => {
      const order = await createOrderAs(buildOrderInputForTest({ userId }));
      const payment = await PaymentModel.create({
        merchantUid: order.merchantUid,
        orderId: order._id,
        buyerName: order.buyerName,
        buyerEmail: order.buyerEmail,
        buyerTel: order.buyerPhone,
        requestAmount: order.finalPrice,
        payMethod: "VIRTUAL_ACCOUNT",
        status,
        methodDetail: {
          type: "PaymentMethodVirtualAccount",
          virtualAccount: {
            bank: "SHINHAN",
            accountNumber: "110-123-456789",
            expiredAt: new Date("2026-08-20T00:00:00.000Z"),
          },
        },
      });
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { paymentId: payment._id } },
      );
    };

    it("주문 상세에서 미발급 청첩장과 미입금 결제의 선택 필드를 생략한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      await createOrderWithVirtualAccount(userId, "PENDING");
      const order = await OrderModel.findOne({ userId }).orFail();
      const detail = await getOwnedOrderDetail(order._id.toString(), userId);

      expect.soft(detail.order).not.toHaveProperty("mobileInvitationStatus");
      expect.soft(detail.order).not.toHaveProperty("mobileInvitationPublicKey");
      expect(detail.payment).toMatchObject({ status: "PENDING" });
      expect(detail.payment).not.toHaveProperty("paidAt");
    });

    it("연결된 상품과 결제가 없으면 목록에서 카테고리와 결제 ID를 생략한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      const order = await createOrderAs(buildOrderInputForTest({ userId }));
      await ProductModel.deleteOne({ _id: order.product.productId });
      const { items } = await listOrdersForUser({ userId });
      expect(items).toHaveLength(1);
      expect.soft(items[0]).not.toHaveProperty("paymentId");
      expect(items[0]?.product).not.toHaveProperty("category");
    });

    it("가상계좌가 발급된 PENDING 주문에는 입금 계좌를 붙인다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      await createOrderWithVirtualAccount(userId, "PENDING");

      const result = await listOrdersForUser({ userId });

      expect(result.items).toMatchObject([
        {
          virtualAccount: { bank: "SHINHAN", accountNumber: "110-123-456789" },
        },
      ]);
    });

    it.each([
      { label: "입금이 끝난", status: "PAID" },
      { label: "취소된", status: "CANCELLED" },
    ] as const)(
      "$label 주문에는 입금 계좌를 붙이지 않는다",
      async ({ status }) => {
        const userId = new mongoose.Types.ObjectId().toString();
        await createOrderWithVirtualAccount(userId, status);

        const result = await listOrdersForUser({ userId });

        expect(result.items).toHaveLength(1);
        expect(result.items[0]).not.toHaveProperty("virtualAccount");
      },
    );
  });

  describe("listAdminOrders", () => {
    const signIn = async (role: "ADMIN" | "USER") => {
      const user = await UserModel.create(buildUserDocumentInput({ role }));
      const token = await encrypt({
        id: user._id.toString(),
        role,
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });
    };

    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("세션이 없으면 UNAUTHENTICATED를 던진다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(listAdminOrders({})).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
    });

    it("관리자가 아니면 FORBIDDEN을 던진다", async () => {
      await signIn("USER");

      await expect(listAdminOrders({})).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    });

    describe("검색(q)", () => {
      const createOrderWithBuyer = async (overrides: Record<string, string>) =>
        createOrderAs(
          buildOrderInputForTest({
            buyerName: "김철수",
            buyerEmail: "chulsoo@example.com",
            buyerPhone: "010-1234-5678",
            ...overrides,
          }),
        );

      it("고객명으로는 찾지 않는다", async () => {
        await createOrderWithBuyer({ buyerName: "김철수" });
        await createOrderWithBuyer({
          buyerName: "박영희",
          buyerEmail: "young@example.com",
        });

        const result = await listAdminOrders({ q: "철수" });

        expect(result.items).toHaveLength(0);
      });

      it("이메일로는 찾지 않는다", async () => {
        await createOrderWithBuyer({ buyerEmail: "chulsoo@example.com" });
        await createOrderWithBuyer({
          buyerName: "박영희",
          buyerEmail: "young@example.com",
        });

        const result = await listAdminOrders({ q: "chulsoo" });

        expect(result.items).toHaveLength(0);
      });

      it("전화번호로는 찾지 않는다", async () => {
        await createOrderWithBuyer({ buyerPhone: "010-1234-5678" });
        await createOrderWithBuyer({
          buyerName: "박영희",
          buyerEmail: "young@example.com",
          buyerPhone: "010-9999-0000",
        });

        const result = await listAdminOrders({ q: "1234" });

        expect(result.items).toHaveLength(0);
      });

      it("이메일 검색에서 대소문자를 비교하지 않는다", async () => {
        await createOrderWithBuyer({ buyerEmail: "ChulSoo@example.com" });

        const result = await listAdminOrders({ q: "chulsoo" });

        expect(result.items).toHaveLength(0);
      });

      // 주문번호는 유일 식별자라 부분일치로 흩뿌리지 않는다(#309 규약).
      it("주문번호는 완전일치로만 찾는다", async () => {
        const order = await createOrderWithBuyer({});
        const saved = await OrderModel.findById(order._id).lean().orFail();
        const merchantUid = saved.merchantUid;

        const exact = await listAdminOrders({ q: merchantUid });
        expect(exact.items.map((o) => o.merchantUid)).toEqual([merchantUid]);

        const partial = await listAdminOrders({
          q: merchantUid.slice(0, 5),
        });
        expect(partial.items).toHaveLength(0);
      });

      it("고객명 검색어의 정규식 문자는 주문번호와 일치하지 않는다", async () => {
        await createOrderWithBuyer({ buyerName: "김(철수)" });
        await createOrderWithBuyer({
          buyerName: "김철수",
          buyerEmail: "young@example.com",
        });

        const result = await listAdminOrders({ q: "(철수)" });

        expect(result.items).toHaveLength(0);
      });

      it("조건에 맞는 주문이 없으면 빈 배열을 리턴한다", async () => {
        await createOrderWithBuyer({});

        const result = await listAdminOrders({ q: "없는고객" });

        expect(result.items).toEqual([]);
      });

      it("검색어와 상태 필터를 함께 적용한다", async () => {
        const target = await createOrderWithBuyer({});
        await OrderModel.updateOne(
          { _id: target._id },
          { orderStatus: "CONFIRMED" },
        );
        const other = await createOrderWithBuyer({});
        await OrderModel.updateOne(
          { _id: other._id },
          { orderStatus: "PENDING" },
        );

        const result = await listAdminOrders({
          q: target.merchantUid,
          status: "CONFIRMED",
        });

        expect(result.items.map((o) => o.merchantUid)).toEqual([
          target.merchantUid,
        ]);
      });

      it("주문번호 검색과 offset 페이지를 함께 적용한다", async () => {
        const order = await createOrderWithBuyer({});

        const result = await listAdminOrders({
          q: order.merchantUid,
          limit: 2,
          page: 1,
        });

        expect(result.items.map((item) => item.merchantUid)).toEqual([
          order.merchantUid,
        ]);
      });
    });

    it("createdAt 내림차순으로 정렬한다", async () => {
      const older = await createOrderAs(buildOrderInputForTest());
      const newer = await createOrderAs(buildOrderInputForTest());
      await setCreatedAt(older._id, new Date("2026-01-01T00:00:00.000Z"));
      await setCreatedAt(newer._id, new Date("2026-02-01T00:00:00.000Z"));

      const result = await listAdminOrders({});

      expect(result.items.map((o) => o.merchantUid)).toEqual([
        newer.merchantUid,
        older.merchantUid,
      ]);
    });

    it("같은 createdAt이면 _id 내림차순으로 tie-break한다", async () => {
      const sameCreatedAt = new Date("2026-08-01T00:00:00.000Z");
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const order = await createOrderAs(buildOrderInputForTest());
        await setCreatedAt(order._id, sameCreatedAt);
        created.push(order.merchantUid);
      }

      const result = await listAdminOrders({});

      expect(result.items.map((o) => o.merchantUid)).toEqual(
        [...created].reverse(),
      );
    });

    it("offset 페이지가 total과 totalPages를 반환하고 행이 중복/누락되지 않는다", async () => {
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const order = await createOrderAs(buildOrderInputForTest());
        await setCreatedAt(order._id, new Date(2026, 0, i + 1));
        created.push(order.merchantUid);
      }

      const firstPage = await listAdminOrders({ limit: 2, page: 1 });
      expect(firstPage.items).toHaveLength(2);
      expect(firstPage).toMatchObject({
        total: 3,
        page: 1,
        limit: 2,
        totalPages: 2,
      });

      const secondPage = await listAdminOrders({
        limit: 2,
        page: 2,
      });
      expect(secondPage.items).toHaveLength(1);
      expect(secondPage.totalPages).toBe(2);

      const paged = [...firstPage.items, ...secondPage.items].map(
        (o) => o.merchantUid,
      );
      expect(new Set(paged).size).toBe(3);
      expect(paged.sort()).toEqual([...created].sort());
    });

    it("네 주문 상태(PENDING/CONFIRMED/COMPLETED/CANCELLED)를 모두 포함한다", async () => {
      const statuses = [
        "PENDING",
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED",
      ] as const;
      for (const status of statuses) {
        const order = await createOrderAs(buildOrderInputForTest());
        await OrderModel.updateOne(
          { _id: order._id },
          { $set: { orderStatus: status } },
        );
      }

      const result = await listAdminOrders({});

      expect(result.items.map((o) => o.orderStatus).sort()).toEqual(
        [...statuses].sort(),
      );
    });

    it("status 필터를 DB 쿼리 단계에서 적용한다", async () => {
      const pending = await createOrderAs(buildOrderInputForTest());
      const confirmed = await createOrderAs(buildOrderInputForTest());
      await OrderModel.updateOne(
        { _id: confirmed._id },
        { $set: { orderStatus: "CONFIRMED" } },
      );

      const result = await listAdminOrders({ status: "PENDING" });

      expect(result.items.map((o) => o.merchantUid)).toEqual([
        pending.merchantUid,
      ]);
    });

    it("status 필터와 offset 페이지를 동시에 적용한다", async () => {
      const orders = [];
      for (let i = 0; i < 3; i += 1) {
        const order = await createOrderAs(buildOrderInputForTest());
        await setCreatedAt(order._id, new Date(2026, 0, i + 1));
        orders.push(order);
      }
      const other = await createOrderAs(buildOrderInputForTest());
      await OrderModel.updateOne(
        { _id: other._id },
        { $set: { orderStatus: "CONFIRMED" } },
      );

      await listAdminOrders({
        status: "PENDING",
        limit: 2,
        page: 1,
      });
      const secondPage = await listAdminOrders({
        status: "PENDING",
        limit: 2,
        page: 2,
      });

      expect(secondPage.items).toMatchObject([{ orderStatus: "PENDING" }]);
    });

    it("빈 DB면 빈 offset 페이지를 리턴한다", async () => {
      const result = await listAdminOrders({});

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    });

    it("잘못된 status는 서비스가 방어적으로 VALIDATION을 던진다", async () => {
      await expect(
        listAdminOrders({ status: "REFUNDED" as never }),
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });

    it("범위를 벗어난 page는 빈 페이지와 전체 건수를 반환한다", async () => {
      await createOrderAs(buildOrderInputForTest());
      const result = await listAdminOrders({ page: 2 });
      expect(result.items).toEqual([]);
      expect(result).toMatchObject({ total: 1, page: 2, totalPages: 1 });
    });

    it("잘못된 limit(소수)은 VALIDATION을 던진다", async () => {
      await expect(listAdminOrders({ limit: 1.5 })).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it.each(["createdAt", "finalPrice"] as const)(
      "%s를 양방향 정렬한다",
      async (sort) => {
        const first = await createOrderAs(buildOrderInputForTest());
        const second = await createOrderAs(buildOrderInputForTest());
        const low = sort === "createdAt" ? new Date("2026-01-01") : 1000;
        const high = sort === "createdAt" ? new Date("2026-02-01") : 2000;
        await OrderModel.updateOne(
          { _id: first._id },
          { $set: { [sort]: low } },
          { timestamps: false, overwriteImmutable: true },
        );
        await OrderModel.updateOne(
          { _id: second._id },
          { $set: { [sort]: high } },
          { timestamps: false, overwriteImmutable: true },
        );

        const asc = await listAdminOrders({ sort, direction: "asc" });
        const desc = await listAdminOrders({
          sort,
          direction: "desc",
        });

        expect(asc.items.map((item) => item.merchantUid)).toEqual([
          first.merchantUid,
          second.merchantUid,
        ]);
        expect(desc.items.map((item) => item.merchantUid)).toEqual([
          second.merchantUid,
          first.merchantUid,
        ]);
      },
    );

    it("DTO는 구매자 정보를 제외하고 productTitle을 평탄화한다", async () => {
      const created = await createOrderAs(
        buildOrderInputForTest({
          product: {
            ...buildOrderInput().product,
            productId: defaultProductId,
            title: "특별한 청첩장",
          },
        }),
      );

      const result = await listAdminOrders({});

      expect(result.items).toHaveLength(1);
      const [order] = result.items;
      assert.isDefined(order);
      expect(order.id).toBe(created._id.toString());
      expect(order.productTitle).toBe("특별한 청첩장");
      expect(Object.keys(order).sort()).toEqual(
        [
          "createdAt",
          "finalPrice",
          "id",
          "merchantUid",
          "orderStatus",
          "productTitle",
        ].sort(),
      );
    });
  });

  describe("cancelPendingOrder", () => {
    it("본인의 결제 전 주문을 CANCELLED로 전이한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createOrderAs(buildOrderInputForTest({ userId }));

      await cancelPendingOrder(order._id.toString());

      const updated = await OrderModel.findById(order._id).lean();
      expect(updated?.orderStatus).toBe("CANCELLED");
      expect(updated?.cancelReason).toBe("주문자 취소");
      expect(updated?.cancelledAt).toBeInstanceOf(Date);
    });

    it("다른 유저의 주문이면 FORBIDDEN을 던지고 상태를 바꾸지 않는다", async () => {
      const ownerId = new mongoose.Types.ObjectId().toString();
      authState.userId = new mongoose.Types.ObjectId().toString();
      const order = await createOrderAs(
        buildOrderInputForTest({ userId: ownerId }),
      );

      await expect(
        cancelPendingOrder(order._id.toString()),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });

      const untouched = await OrderModel.findById(order._id).lean();
      expect(untouched?.orderStatus).toBe("PENDING");
    });

    it("결제가 끝난 주문은 VALIDATION을 던지고 상태를 바꾸지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createOrderAs(buildOrderInputForTest({ userId }));
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { orderStatus: "CONFIRMED" } },
      );

      await expect(
        cancelPendingOrder(order._id.toString()),
      ).rejects.toMatchObject({
        code: "VALIDATION",
        message: "결제 전 주문만 취소할 수 있습니다.",
      });

      const untouched = await OrderModel.findById(order._id).lean();
      expect(untouched?.orderStatus).toBe("CONFIRMED");
      expect(untouched?.cancelledAt).toBeUndefined();
    });

    it("가상계좌 결제수단 주문은 결제 동기화 전이어도 취소하지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createOrderAs(
        buildOrderInputForTest({ userId, payMethod: "VIRTUAL_ACCOUNT" }),
      );

      await expect(
        cancelPendingOrder(order._id.toString()),
      ).rejects.toMatchObject({ code: "VALIDATION" });

      const untouched = await OrderModel.findById(order._id).lean();
      expect(untouched?.orderStatus).toBe("PENDING");
    });

    it("가상계좌가 발급된 PENDING 주문은 이 경로로 취소하지 않는다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createOrderAs(buildOrderInputForTest({ userId }));
      await OrderModel.updateOne(
        { _id: order._id },
        { $set: { paymentId: new mongoose.Types.ObjectId() } },
      );

      await expect(
        cancelPendingOrder(order._id.toString()),
      ).rejects.toMatchObject({ code: "VALIDATION" });

      const untouched = await OrderModel.findById(order._id).lean();
      expect(untouched?.orderStatus).toBe("PENDING");
    });
  });

  // cancelExpiredPendingOrders는 취소 전 PG 실제 상태를 확인하도록 payment.ts로
  // 이관됐다(GH #78) — 관련 테스트는 src/server/data/payment.integration.test.ts의
  // describe("cancelExpiredPendingOrders", ...)로 옮겼다.
});
