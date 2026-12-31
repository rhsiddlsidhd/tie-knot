import "server-only";
import { expect, it, vi } from "vitest";
import { findPublishedMobileInvitationByPublicKey } from "./mobile-invitation";

// 실제 Data Cache는 값을 JSON으로 저장하므로 캐시에서 읽은 Date는 문자열이 된다.
vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>) => async () =>
    JSON.parse(JSON.stringify(await read())),
}));
vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("@/server/db/order", () => ({ OrderModel: {} }));
vi.mock("@/server/db/mobile-invitation", () => ({
  MobileInvitationModel: {
    findOne: () => ({
      lean: async () => ({
        status: "published",
        productId: "product",
        venue: "예식장",
        weddingDate: new Date("2027-03-20T04:00:00.000Z"),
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

it("캐시에서 읽은 공개 청첩장의 예식일을 Date로 돌려준다", async () => {
  const result = await findPublishedMobileInvitationByPublicKey("public");
  expect(result).toHaveProperty(
    "content.weddingDate",
    new Date("2027-03-20T04:00:00.000Z"),
  );
});

it("공개 청첩장은 주문을 조회하지 않고 구매한 옵션을 돌려주지 않는다", async () => {
  const result = await findPublishedMobileInvitationByPublicKey("public");
  expect(result).toHaveProperty("status", "published");
  expect(result).not.toHaveProperty("features");
});
