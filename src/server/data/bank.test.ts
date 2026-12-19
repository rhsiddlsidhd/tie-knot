import "server-only";
import { afterEach, expect, it, vi } from "vitest";
import { listBanks } from "./bank";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("은행 목록이 누락된 외부 응답은 빈 목록으로 처리하지 않고 오류로 전달한다", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));
  await expect(listBanks()).rejects.toMatchObject({
    category: "EXTERNAL_SERVICE",
  });
});
