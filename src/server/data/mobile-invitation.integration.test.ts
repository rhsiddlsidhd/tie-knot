import "server-only";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { AppError } from "@/domain/error";
import { dbConnect } from "@/server/db/connect";
import { MobileInvitationModel } from "@/server/db/mobile-invitation";
import { OrderModel } from "@/server/db/order";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { clearCollections } from "@test/support/setup/clear-collections";
import type * as AuthModule from "@/server/data/auth";
import {
  saveMobileInvitationForOrder,
  setMobileInvitationStatusForCurrentUser,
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

describe("invitation", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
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

  it("22자 base64url 공개 키를 발급한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);

    const invitation = await saveMobileInvitationForOrder(
      order._id.toString(),
      userId,
      buildContent(),
    );

    expect(invitation.publicKey).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it("같은 주문을 수정하면 기존 공개 키를 유지한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(userId);
    const first = await saveMobileInvitationForOrder(
      order._id.toString(),
      userId,
      buildContent(),
    );

    const second = await saveMobileInvitationForOrder(
      order._id.toString(),
      userId,
      {
        ...buildContent(),
        venue: "변경된 예식장",
      },
    );

    expect(second._id.toString()).toBe(first._id.toString());
    expect(second.publicKey).toBe(first.publicKey);
    expect(second.venue).toBe("변경된 예식장");
  });

  it("같은 사용자의 서로 다른 주문에 별도 청첩장을 생성한다", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const firstOrder = await createEligibleOrder(userId);
    const secondOrder = await createEligibleOrder(userId);

    const first = await saveMobileInvitationForOrder(
      firstOrder._id.toString(),
      userId,
      buildContent(),
    );
    const second = await saveMobileInvitationForOrder(
      secondOrder._id.toString(),
      userId,
      buildContent(),
    );

    expect(second._id.toString()).not.toBe(first._id.toString());
    expect(second.publicKey).not.toBe(first.publicKey);
    expect(await MobileInvitationModel.countDocuments({ userId })).toBe(2);
  });

  it("다른 사용자의 주문이면 FORBIDDEN을 던진다", async () => {
    const ownerId = new mongoose.Types.ObjectId().toString();
    const order = await createEligibleOrder(ownerId);

    await expect(
      saveMobileInvitationForOrder(
        order._id.toString(),
        new mongoose.Types.ObjectId().toString(),
        buildContent(),
      ),
    ).rejects.toMatchObject({ category: "FORBIDDEN" });
    await expect(
      saveMobileInvitationForOrder(
        order._id.toString(),
        new mongoose.Types.ObjectId().toString(),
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
      saveMobileInvitationForOrder(
        order._id.toString(),
        userId,
        buildContent(),
      ),
    ).rejects.toMatchObject({ category: "VALIDATION" });
  });

  describe("setMobileInvitationStatusForCurrentUser", () => {
    it("발행하면 주문을 COMPLETED로 전이한다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createEligibleOrder(userId);
      await saveMobileInvitationForOrder(
        order._id.toString(),
        userId,
        buildContent(),
      );

      await setMobileInvitationStatusForCurrentUser(
        order._id.toString(),
        "published",
      );

      const updated = await OrderModel.findById(order._id).lean();
      expect(updated?.orderStatus).toBe("COMPLETED");
    });

    it("다시 비공개로 되돌리면 주문도 CONFIRMED로 되돌린다", async () => {
      const userId = new mongoose.Types.ObjectId().toString();
      authState.userId = userId;
      const order = await createEligibleOrder(userId);
      await saveMobileInvitationForOrder(
        order._id.toString(),
        userId,
        buildContent(),
      );
      await setMobileInvitationStatusForCurrentUser(
        order._id.toString(),
        "published",
      );

      await setMobileInvitationStatusForCurrentUser(
        order._id.toString(),
        "draft",
      );

      const updated = await OrderModel.findById(order._id).lean();
      expect(updated?.orderStatus).toBe("CONFIRMED");
    });
  });
});
