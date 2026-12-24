import "server-only";
import { expect, it, vi } from "vitest";
import { findPublishedMobileInvitationByPublicKey } from "./mobile-invitation";

vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>) => read,
}));
vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("@/server/db/order", () => ({
  OrderModel: {
    findById: () => ({ select: () => ({ lean: async () => null }) }),
  },
}));
vi.mock("@/server/db/mobile-invitation", () => ({
  MobileInvitationModel: {
    findOne: () => ({
      lean: async () => ({
        status: "published",
        productId: "product",
        venue: "예식장",
      }),
    }),
  },
}));

it("지하철역을 입력하지 않으면 공개 콘텐츠에서 역 이름을 생략한다", async () => {
  const result = await findPublishedMobileInvitationByPublicKey("public");
  expect(result).toMatchObject({
    status: "published",
    content: { venue: "예식장" },
  });
  expect(result).not.toHaveProperty("content.subwayStation");
});
