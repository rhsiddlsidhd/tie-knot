import "server-only";
import { expect, it } from "vitest";
import { MobileInvitationModel } from "./mobile-invitation";

it("발행 상태를 지정하지 않은 초대장은 초안으로 시작한다", () => {
  expect(new MobileInvitationModel().status).toBe("draft");
});
