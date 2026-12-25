import "server-only";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import mongoose from "mongoose";
import { AppError } from "@/domain/error";
import { dbConnect } from "@/server/db/connect";
import { MobileInvitationModel } from "@/server/db/mobile-invitation";
import { OrderModel } from "@/server/db/order";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { clearCollections } from "@test/support/setup/clear-collections";
import type * as AuthModule from "@/server/data/auth";
import {
  findOwnedMobileInvitationByOrder,
  findOwnedMobileInvitationPreviewByOrder,
  saveMobileInvitation,
  updateMobileInvitationStatus,
} from "@/server/data/mobile-invitation";

// 세션 조회만 대체한다(partial mock) — 쿠키/JWT는 이 파일의 검증 대상이 아니다.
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

// 지정한 사용자로 로그인한 상태에서 실제 공개 함수를 호출한다.
const saveMobileInvitationAs = (
  userId: string,
  ...input: Parameters<typeof saveMobileInvitation>
) => {
  authState.userId = userId;
  return saveMobileInvitation(...input);
};

describe("invitation", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const createEligibleOrder = async (userId: string) => {
    const input = buildOrderInput({ userId });
    return OrderModel.create({
      ...input,
      merchantUid: `ORDER-${new mongoose.Types.ObjectId().toString()}`,
      orderStatus: "CONFIRMED",
      finalPrice: input.product.pricing.discountedPrice,
    });
  };

  const buildContent = () => ({
    groom: { name: "김철수", phone: "010-1111-2222" },
    bride: { name: "이영희", phone: "010-3333-4444" },
    weddingDate: "2026-12-25",
    weddingTime: "13:00",
    venue: "그랜드 웨딩홀",
    address: "서울시 강남구",
    addressDetail: "3층",
    guestbookEnabled: true,
    thumbnailImages: [
      "https://example.com/thumbnail-1.jpg",
      "https://example.com/thumbnail-2.jpg",
      "https://example.com/thumbnail-3.jpg",
    ],
    galleryImages: ["https://example.com/gallery.jpg"],
  });

  it.each([
    ["13:00", "2026-12-25T04:00:00.000Z"],
    ["08:00", "2026-12-24T23:00:00.000Z"],
  ])(
    "서버 시간대가 UTC여도 %s 예식을 한국 시간으로 저장한다",
    async (weddingTime, expected) => {
      vi.stubEnv("TZ", "UTC");
      expect(new Date().getTimezoneOffset()).toBe(0);
      const userId = new mongoose.Types.ObjectId().toString();
      const order = await createEligibleOrder(userId);

      await saveMobileInvitationAs(userId, order._id.toString(), {
        ...buildContent(),
        weddingTime,
      });

      const stored = await MobileInvitationModel.findOne().lean();
      expect(stored?.weddingDate.toISOString()).toBe(expected);
    },
  );

  it("22자 base64url 공개 키를 발급한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);

    const invitation = await saveMobileInvitationAs(
      userId,
      order._id.toString(),
      buildContent(),
    );

    expect(invitation.publicKey).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it("같은 주문을 수정하면 기존 공개 키를 유지한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);
    const first = await saveMobileInvitationAs(
      userId,
      order._id.toString(),
      buildContent(),
    );

    const second = await saveMobileInvitationAs(userId, order._id.toString(), {
      ...buildContent(),
      venue: "변경된 예식장",
    });

    expect(second).toStrictEqual({ publicKey: first.publicKey });
    expect(await MobileInvitationModel.find().lean()).toMatchObject([
      { publicKey: first.publicKey, venue: "변경된 예식장" },
    ]);
  });

  it("같은 사용자의 서로 다른 주문에 별도 청첩장을 생성한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const firstOrder = await createEligibleOrder(userId);
    const secondOrder = await createEligibleOrder(userId);

    const first = await saveMobileInvitationAs(
      userId,
      firstOrder._id.toString(),
      buildContent(),
    );
    const second = await saveMobileInvitationAs(
      userId,
      secondOrder._id.toString(),
      buildContent(),
    );

    expect(second.publicKey).not.toBe(first.publicKey);
    expect(await MobileInvitationModel.countDocuments({ userId })).toBe(2);
  });

  it("다른 사용자의 주문이면 FORBIDDEN을 던진다", async () => {
    const ownerId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(ownerId);

    await expect(
      saveMobileInvitationAs(
        new mongoose.Types.ObjectId().toString(),
        order._id.toString(),
        buildContent(),
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      saveMobileInvitationAs(
        new mongoose.Types.ObjectId().toString(),
        order._id.toString(),
        buildContent(),
      ),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("결제 완료 전 주문이면 VALIDATION을 던진다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const input = buildOrderInput({ userId });
    const order = await OrderModel.create({
      ...input,
      merchantUid: `ORDER-${new mongoose.Types.ObjectId().toString()}`,
      orderStatus: "PENDING",
      finalPrice: input.product.pricing.discountedPrice,
    });

    await expect(
      saveMobileInvitationAs(userId, order._id.toString(), buildContent()),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("소유자의 조회는 화면에 필요한 값만 돌려주고 DB 식별자를 내보내지 않는다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);
    const orderId = order._id.toString();
    const { publicKey } = await saveMobileInvitationAs(
      userId,
      orderId,
      buildContent(),
    );

    const invitation = await findOwnedMobileInvitationByOrder(orderId, userId);
    const preview = await findOwnedMobileInvitationPreviewByOrder(
      orderId,
      userId,
    );

    expect(invitation).toMatchObject({
      publicKey,
      status: "draft",
      theme: "default",
    });
    for (const field of ["_id", "userId", "orderId", "subwayStation"])
      expect(invitation).not.toHaveProperty(field);
    expect(preview).toMatchObject({
      publicKey,
      productId: order.product.productId.toString(),
      content: { venue: "그랜드 웨딩홀" },
      features: [],
    });
  });

  it("청첩장이 없는 주문의 조회는 null을 돌려준다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);
    const orderId = order._id.toString();

    expect(await findOwnedMobileInvitationByOrder(orderId, userId)).toBeNull();
    expect(
      await findOwnedMobileInvitationPreviewByOrder(orderId, userId),
    ).toBeNull();
  });

  describe("updateMobileInvitationStatus", () => {
    it("발행하면 주문을 COMPLETED로 전이한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createEligibleOrder(userId);
      await saveMobileInvitationAs(
        userId,
        order._id.toString(),
        buildContent(),
      );

      await updateMobileInvitationStatus(order._id.toString(), "published");

      const updated = await OrderModel.findById(order._id).lean();
      expect(updated?.orderStatus).toBe("COMPLETED");
    });

    it("다시 비공개로 되돌리면 주문도 CONFIRMED로 되돌린다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createEligibleOrder(userId);
      await saveMobileInvitationAs(
        userId,
        order._id.toString(),
        buildContent(),
      );
      await updateMobileInvitationStatus(order._id.toString(), "published");

      await updateMobileInvitationStatus(order._id.toString(), "draft");

      const updated = await OrderModel.findById(order._id).lean();
      expect(updated?.orderStatus).toBe("CONFIRMED");
    });
  });
});
